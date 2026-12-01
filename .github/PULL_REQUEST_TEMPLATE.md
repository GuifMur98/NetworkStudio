## Resumen del cambio
<!-- Describe brevemente qué añade o corrige este Pull Request -->

## Tipo de cambio (GitFlow)
- [ ] `feature/*` → `develop` (nueva funcionalidad o contenido)
- [ ] `release/v*` → `main` & `develop` (preparación de release)
- [ ] `hotfix/*` → `main` & `develop` (corrección urgente en producción)

## Lista de verificación
- [ ] `npm run validate` pasa sin errores
- [ ] `npx tsc --noEmit` pasa sin errores
- [ ] `npm run build` compila limpio
- [ ] No se incluyeron archivos `.env`, contraseñas ni bases de datos `*.db`
