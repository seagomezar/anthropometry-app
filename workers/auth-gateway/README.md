# Atelier Antropometría — Micro-Gateway JWT (`workers/auth-gateway`)

Micro-gateway de autenticación serverless **100% gratuito (`$0/mes`)** para Cloudflare Workers Free Tier (100,000 peticiones diarias incluidas) y **cero dependencias `npm`**.

## Características de Seguridad
- **WebCrypto puro (`crypto.subtle`):** `PBKDF2-HMAC-SHA256` con 100,000 iteraciones (`pbkdf2$100000$<salt>$<hash>`), 100% compatible con los hashes existentes de `src/Utils/cryptoUtils.js`.
- **JWT `HS256` con Row-Level Security (RLS) de Hasura:** Emite tokens de 12 horas con `https://hasura.io/jwt/claims` (`x-hasura-default-role: "nutritionist"`, `x-hasura-nutritionist-id: "<id>"`), eliminando por completo la necesidad de `REACT_APP_HASURA_ADMIN_SECRET` en el navegador.
- **Protección de borde:** Lista blanca de orígenes CORS (`ALLOWED_ORIGINS`), escape de comodines SQL `_ilike` y limitación de tasa en memoria por IP (`429 Too Many Requests`).

## Despliegue Gratuito en 3 Pasos

### 1. Configurar secretos en Cloudflare Workers
Genera un secreto JWT aleatorio de al menos 32 caracteres (por ejemplo `openssl rand -hex 32`) y cárgalo junto con el Admin Secret de Hasura:

```bash
cd workers/auth-gateway
npx wrangler secret put HASURA_ADMIN_SECRET
npx wrangler secret put JWT_SECRET
npx wrangler deploy
```

*(Opcional para acceso Super Admin vía el mismo gateway)*:
```bash
npx wrangler secret put ADMIN_EMAIL
npx wrangler secret put ADMIN_PASSWORD
```

### 2. Activar verificación JWT en Hasura Cloud
En **Hasura Cloud Console -> Project Settings -> Env Vars**, añade la variable `HASURA_GRAPHQL_JWT_SECRET` con el mismo `JWT_SECRET` del paso anterior:

```json
{"type":"HS256","key":"<TU_JWT_SECRET_DE_32_CARACTERES_O_MAS>"}
```

### 3. Conectar el Frontend (`REACT_APP_AUTH_GATEWAY_URL`)
Configura la URL publicada del Worker (por ejemplo `https://atelier-auth-gateway.<tu-subdominio>.workers.dev`) en `.env` local o en **GitHub Repository Secrets -> `REACT_APP_AUTH_GATEWAY_URL`** (y deja vacío `REACT_APP_HASURA_ADMIN_SECRET` en el build del cliente).

## Endpoints Expuestos
| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `POST` | `/auth/register` | Auto-registro de especialista, verificación de correo único y emisión de JWT `HS256` (12 h). |
| `POST` | `/auth/login` | Inicio de sesión de especialista (PBKDF2 en Worker) o Super Admin y emisión de JWT `HS256`. |
| `GET` | `/auth/profile` | Lectura autenticada por `Authorization: Bearer <jwt>` del perfil y membrete PDF (sin exponer `password`). |
| `PUT` | `/auth/profile` | Actualización autenticada de datos de contacto, membrete PDF y cambio seguro de contraseña. |
