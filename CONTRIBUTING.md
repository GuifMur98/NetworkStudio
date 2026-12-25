# Guía de Contribución y Flujo GitFlow — NetworkStudio

Este repositorio sigue estrictamente el modelo **GitFlow** con versionado semántico (**SemVer `vMAJOR.MINOR.PATCH`**).

## Ramas Principales

| Rama | Propósito | Regla |
| :--- | :--- | :--- |
| **`main`** | Código estable en producción y releases etiquetados (`v1.0.0`, `v1.1.0`, `v1.2.0`, ...). | Solo recibe merges desde `release/*` o `hotfix/*`. |
| **`develop`** | Rama de integración continua para nuevas características. | Base para todas las ramas `feature/*`. |

## Ramas de Soporte

- **`feature/<nombre>`**: Se crea desde `develop` y vuelve a `develop`.
  ```bash
  git checkout develop
  git checkout -b feature/nuevo-lab-bgp
  ```
- **`release/vX.Y.Z`**: Se crea desde `develop` para preparar una nueva versión (`package.json`, `desktop/package.json`, `CHANGELOG.md`) y se fusiona tanto en `main` (con tag `vX.Y.Z`) como de vuelta en `develop`.
- **`hotfix/vX.Y.Z`**: Se crea desde `main` para corregir un bug crítico en producción, se etiqueta y se fusiona en `main` y `develop`.

## Convención de Commits (Conventional Commits)
Usa prefijos claros:
- `feat:` nueva funcionalidad o laboratorio
- `fix:` corrección de error
- `docs:` documentación
- `chore:` mantenimiento, CI/CD, versiones

## Publicar una Nueva Versión (Release + Ejecutable Automático)

Usa el asistente incluido en Windows (valida contenido, tests y TypeScript, compila `next build`, actualiza `package.json`, `desktop/package.json` y `CHANGELOG.md` en **UTF-8 sin BOM**, fusiona a `main` con tag `vX.Y.Z` y re-fusiona a `develop`):

```powershell
powershell -ExecutionPolicy Bypass -File tools/release.ps1 -Version 1.2.0
```

Luego publica las ramas y el tag en GitHub (en Windows detrás de proxy con `GIT_SSL_CAINFO`, usa `-c http.sslBackend=openssl` si `schannel` no confía en el certificado raíz temporal):

```bash
git push origin main develop --tags
```

> **Opcional (Pull Request de revisión antes de etiquetar):** Si prefieres revisar cambios en `develop` antes de publicar un tag, abre primero un PR `develop → main` en GitHub; tras aprobar/fusionar el PR, sincroniza `main` y `develop` y ejecuta el tag o el workflow manual `.github/workflows/release.yml`.

Al recibir el tag `v1.2.0` (o mediante ejecución manual `workflow_dispatch`), el workflow `.github/workflows/release.yml` compilará automáticamente `NetworkStudio-Setup-1.2.0.exe` + `NetworkStudio-Portable-1.2.0.exe`, adjuntará `latest.yml`, `.blockmap` y `SHA256SUMS.txt` y los publicará en **GitHub Releases**, quedando visibles de inmediato en **Configuración → Actualizaciones (`/settings#updates`)** dentro de la plataforma.

> **Higiene del repositorio:** Nunca confirmes archivos de `public/OVA-GNS3/`, `*.ova`, `*.qcow2`, `.env`, `data/*.db` ni `dist/` en Git (todos están protegidos por `.gitignore` y excluidos del instalador `.exe`).
