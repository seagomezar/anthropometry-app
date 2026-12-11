# Atelier Antropometría v1.0: Lanzamiento Público SaaS ($0/mes)

## 1. Problem Statement
Los nutricionistas deportivos y antropometristas certificados ISAK dependen hoy de hojas de cálculo frágiles en Excel o licencias de escritorio costosas ($20 a $60 USD mensuales) sin movilidad multiplataforma ni trazabilidad longitudinal limpia. Por otro lado, la arquitectura previa de **Atelier Antropometría** exigía alta manual de especialistas por un administrador, carecía de un entorno de demostración sin fricción para visitantes y requería migrar hacia autenticación JWT con aislamiento Row-Level Security (RLS) sin exponer credenciales maestras en el navegador.

## 2. Dirección Recomendada
Lanzar **Atelier Antropometría v1.0** como una plataforma SaaS **100% gratuita (`$0/mes` de costo operativo), escalable y ultraligera (cero dependencias nuevas en `package.json`)**, articulada en cuatro pilares:
1. **Onboarding Instantáneo Sin Costo de Servidor (`demoDataProvider`):** Laboratorio interactivo precargado en `sessionStorage` con atletas multideporte, controles longitudinales ISAK Nivel 1/Nivel 2 y somatotipos de referencia, accesible en 1 clic desde la portada sin tráfico hacia la base de datos.
2. **Auto-Registro Público y Auth Serverless JWT (`workers/auth-gateway` + Hasura RLS):** Micro-gateway en Cloudflare Workers basado exclusivamente en WebCrypto estándar (`PBKDF2-HMAC-SHA256` 100k iteraciones + `HS256` JWT) con aislamiento multi-inquilino por `X-Hasura-Nutritionist-Id`, manteniendo compatibilidad progresiva inmediata con Hasura Cloud.
3. **Motor Cineantropométrico ISAK v2:** Soporte completo para Perfil Restringido (Nivel 1: Yuhasz, Faulkner, Jackson & Pollock 3P/7P, Durnin & Womersley, Lee, Rocha, IMO, SDD/SAD) y Perfil Completo (Nivel 2: Fraccionamiento Anatómico de 5 Masas de Deborah Kerr 1988) con metas clínicas personalizadas por atleta y control.
4. **Reportes Clínicos A4 de Calidad Editorial:** Ficha PDF vectorial nativa con Somatocarta SVG, membrete profesional del especialista (`clinic_name`, `professional_license`, `isak_certification`) y comparativa longitudinal (`Δ`) frente al control previo.

## 3. Supuestos Clave
- **Conversión por prueba inmediata:** Permitir explorar expedientes reales, somatocartas y exportación PDF en menos de 3 segundos sin formulario previo maximiza la conversión a cuenta profesional.
- **Sostenibilidad `$0/mes`:** GitHub Pages (frontend estático) + Cloudflare Workers Free Tier (100,000 solicitudes/día para Auth JWT) + Hasura Cloud / Neon Postgres Free Tier soportan miles de especialistas activos sin costos fijos.
- **Paridad criptográfica WebCrypto:** El formato `pbkdf2$100000$<saltHex>$<hashHex>` permite verificar las mismas credenciales tanto en el Worker serverless como en el modo de compatibilidad directa durante la transición.

## 4. Alcance MVP v1.0
- Migración viva e idempotente en Hasura Cloud (columnas ISAK Nivel 2 Kerr, `prm_wrist`, metas clínicas por atleta/medición, membrete profesional en `nutritionist` y permisos RLS para el rol `nutritionist`).
- Micro-gateway `workers/auth-gateway` (`POST /auth/register`, `POST /auth/login`, `GET /auth/profile`, `PUT /auth/profile`) con CORS, rate-limiting por IP y suite unitaria Vitest.
- `demoDataProvider` completo en navegador con 4 atletas multideporte, 6 evaluaciones longitudinales y 7 somatotipos canónicos.
- Portada renovada con acceso en 1 clic a **Demo Instantánea**, modal de **Auto-Registro Profesional Gratis**, barra superior de conversión en modo demo y configuración de membrete clínico en **Mi Perfil Profesional**.

## 5. Not Doing (Fuera de Alcance v1.0)
- **Pasarelas de cobro o planes freemium bloqueados:** El acceso completo permanece 100% gratuito para acelerar adopción orgánica en universidades, clubes y consultorios.
- **Servicios SMTP pagos para correos transaccionales:** Se evita cualquier proveedor con cuota mensual o riesgo de bloqueo; la asistencia de credenciales sigue un flujo institucional ligero.
- **Almacenamiento en nube de PDFs o imágenes pesadas:** Todos los reportes A4 y gráficos vectoriales se generan bajo demanda en el cliente con costo de almacenamiento `$0`.
- **Nuevos paquetes `npm`:** Toda la criptografía, validación, gráficos vectoriales y pasarela JWT se construyen sobre APIs estándar de la plataforma web y dependencias ya auditadas.
