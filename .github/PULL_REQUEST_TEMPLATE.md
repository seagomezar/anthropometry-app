## Resumen del cambio
<!-- Describe brevemente qué cambia y por qué. Si viene de un swarm o PR grande, resume las capas afectadas. -->

## Capas afectadas
- [ ] **Capa 1 — Motor Clínico / Seguridad** (`retultsProvider.js`, `authProvider.js`, `cryptoUtils.js`, `workers/auth-gateway/`)
- [ ] **Capa 2 — Datos, Estado e i18n** (`demoDataProvider.js`, `dataProvider.js`, `features.js`, `translations/`)
- [ ] **Capa 3 — UI, Gráficos, PDF y Voz** (`src/Components/`, `src/theme/`)
- [ ] **Capa 4 — Pruebas, Scripts y CI** (`cypress/`, `src/e2e-simulation/`, `scripts/`, `.github/`)

## Checklist de revisión (6 pasos)
- [ ] `npm run lint` y `npm test` pasan sin errores
- [ ] `npm run build` compila limpio
- [ ] `npm run review:i18n` sin claves faltantes ni paridad rota `es`/`en`
- [ ] `npm run review:walkthrough` revisado para diffs grandes (>500 líneas o >10 archivos)
- [ ] `npm run qa:visual` (o Cypress E2E) validado si hubo cambios de UI / CSS / gráficos / PDF
- [ ] `TESTING.md` y `README.md` del directorio siguen actualizados si cambiaron invariantes o suites

## Notas para el revisor / Riesgos conocidos
<!-- Señala trade-offs, casos borde o áreas donde quieras doble revisión. -->
