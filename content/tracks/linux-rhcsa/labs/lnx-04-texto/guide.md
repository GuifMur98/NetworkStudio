# Procesado de texto: grep, sed, awk y pipelines

## Objetivos
- Filtrar eventos de interés en archivos de registro mediante `grep`.
- Extraer columnas delimitadas por espacios utilizando `awk`.
- Eliminar duplicados y ordenar salidas de texto mediante tuberías (`|`) con `sort -u`.
- Redirigir la salida estándar hacia archivos de reporte para auditoría rápida.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Prepara el archivo de muestra `/tmp/access.log` con registros simulados de autenticación (incluyendo líneas con `FAILED` y al menos una IP repetida) o utiliza `/var/log/auth.log` si existe en el sistema. Filtra las líneas que contengan `FAILED` y guárdalas en `/tmp/errores.txt`.
2. Procesa `/tmp/errores.txt` con `awk` para extraer únicamente la primera columna (dirección IP origen), ordénala y elimina duplicados guardando el resultado en `/tmp/ips_unicas.txt`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras generar ambos archivos; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `test -f /tmp/errores.txt && echo FOUND` — espera `FOUND` *(50 pts)*
- **SRV1**: `test -f /tmp/ips_unicas.txt && echo FOUND` — espera `FOUND` *(50 pts)*

Para inspeccionar manualmente que los datos extraídos son exactos:
```bash
cat /tmp/errores.txt
cat /tmp/ips_unicas.txt
```

## Preguntas de repaso
- **¿Por qué `sort -u` o `sort | uniq` requieren que las líneas estén ordenadas antes de deduplicar?** Porque `uniq` únicamente compara líneas adyacentes; si dos líneas idénticas están separadas en la entrada, `uniq` no las fusionará sin un `sort` previo.
- **¿Cómo especificas en `awk` un delimitador distinto al espacio en blanco, como `:` en `/etc/passwd`?** Mediante la opción `-F:` (por ejemplo, `awk -F: '{print $1}' /etc/passwd`).
- **¿Para qué sirve `grep -E` frente a `grep` básico?** Habilita expresiones regulares extendidas (ERE), permitiendo usar `+`, `?`, `|` y agrupaciones `()` sin necesidad de escaparlas con barra invertida.
