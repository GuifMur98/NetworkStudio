---
title: "Bash Scripting en RHEL 9: Condicionales, Bucles, Argumentos y Exit Codes"
order: 8
duration: 45
objectives:
  - "Construir scripts ejecutables con shebang `#!/bin/bash`, permisos adecuados y manejo seguro de variables posicionales (`$0`, `$1`, `$#`, `$@`, `$*`)."
  - "Implementar lógica de decisión con `[[ ... ]]`, estructuras `if/elif/else` y `case`, además de iteraciones `for` y `while`."
  - "Controlar el flujo de errores con códigos de retorno (`$?`, `exit 0/1`) y modo estricto (`set -euo pipefail`) orientado a tareas del examen EX200."
examTopics: ["EX200 2.1", "EX200 2.2"]
lab: "lnx-05-bash"
quiz:
  - q: "¿Cuál es la diferencia fundamental entre `\"$@\"` y `\"$*\"` al pasar argumentos con espacios dentro de un script Bash?"
    options:
      - "`\"$@\"` expande cada argumento posicional como una palabra separada entre comillas, mientras `\"$*\"` los une en una sola cadena delimitada por `$IFS`"
      - "`\"$*\"` borra el primer argumento (`$1`) y `\"$@\"` lo duplica"
      - "`\"$@\"` solo funciona dentro de bucles `while` y `\"$*\"` solo en `case`"
      - "Ambos son idénticos en cualquier contexto de comillas dobles"
    answer: 0
    explain: "Usar `\"$@\"` preserva exactamente los límites de cada parámetro recibido (por ejemplo, nombres de archivo con espacios), evitando fragmentación accidental."
  - q: "Dentro de una expresión condicional `[[ ... ]]` en Bash, ¿qué operador debes usar para comparar igualdad numérica entera frente a igualdad de cadenas?"
    options:
      - "`-eq` para comparación numérica entera y `==` (o `=`) para comparación lexicográfica de cadenas"
      - "`==` para números enteros y `-eq` para comparar rutas de archivos"
      - "`-f` para enteros y `-d` para cadenas de texto"
      - "`!=` exclusivamente para ambos casos sin distinción"
    answer: 0
    explain: "En Bash, `-eq`, `-ne`, `-lt`, `-gt` evalúan enteros aritméticos, mientras que `==` y `!=` comparan texto."
  - q: "Si un comando previo falla dentro de un script, ¿qué variable especial contiene su código de salida y qué valor indica éxito?"
    options:
      - "`$?` almacena el código de retorno y `0` indica ejecución exitosa sin errores"
      - "`$#` almacena el código de retorno y `1` indica éxito"
      - "`$0` almacena el último error y `255` indica éxito"
      - "`$$` almacena el código de retorno y `-1` indica éxito"
    answer: 0
    explain: "Por convención POSIX, `0` equivale a éxito (`true`) y cualquier entero entre `1` y `255` indica fallo o condición específica."
  - q: "¿Qué efecto combina `set -euo pipefail` al inicio de un script administrativo en RHEL 9?"
    options:
      - "Aborta ante comandos fallidos (`-e`), prohíbe variables no definidas (`-u`) y hace que un pipeline falle si cualquier etapa intermedia falla (`pipefail`)"
      - "Desactiva los permisos de ejecución y convierte todos los errores en `exit 0`"
      - "Fuerza que el script se ejecute únicamente como usuario `nobody`"
      - "Redirige automáticamente toda la salida estándar a `/dev/null`"
    answer: 0
    explain: "Sin `pipefail`, un pipeline `cmd_que_falla | grep algo` devolvería el código de `grep` en lugar del error real del primer comando."
---
## Para qué sirve este tema

En el examen **RHCSA EX200** y en la operación diaria de sistemas **RHEL 9 / Rocky Linux 9**, automatizar verificaciones repetitivas, respaldos, auditorías de usuarios o comprobaciones de conectividad mediante scripts de **Bash** marca la diferencia entre administrar un servidor de forma artesanal o hacerlo de manera reproducible y auditable. Con frecuencia, el candidato debe escribir un script bajo `/usr/local/bin/`, aceptar argumentos por línea de comandos, recorrer listas de hosts o archivos, detectar si existen rutas en el sistema de archivos y devolver códigos de salida coherentes (`0` o distintos de cero) para integrarse con `cron`, `systemd` o herramientas de monitoreo.

Además, un script mal diseñado —sin *shebang*, sin entrecomillado de variables o ignorando fallos intermedios en *pipelines*— puede provocar borrados accidentales o falsos positivos en producción. Dominar el modelo de ejecución del intérprete, los comparadores modernos `[[ ... ]]`, las estructuras de control `if/case/for/while` y la semántica de *exit codes* te permitirá resolver con seguridad los objetivos oficiales **EX200 2.1 y 2.2**.

## 1. Shebang, Permisos de Ejecución y Modelo de Arranque del Script

Cuando ejecutas un archivo directamente por su ruta (por ejemplo `/usr/local/bin/check_net.sh`), el kernel Linux lee los dos primeros bytes del archivo (`#!`, conocido como *shebang*). Si encuentra `#!/bin/bash`, invoca al binario `/bin/bash` pasándole la ruta del script como argumento. En cambio, si omites el *shebang* o usas `#!/bin/sh`, el sistema puede interpretarlo en modo POSIX estricto (`sh`), donde construcciones avanzadas de Bash como `[[ ... ]]` o arreglos fallan con errores de sintaxis.

Para que un script sea invocable directamente sin anteponer `bash`, debe cumplir dos requisitos simultáneos:
1. Tener el *shebang* `#!/bin/bash` exactamente en la **línea 1, columna 1** (sin espacios previos ni caracteres ocultos CRLF de Windows).
2. Contar con permiso de lectura y ejecución (`chmod +x` o `chmod 755` para scripts globales en `/usr/local/bin/`).

| Elemento | Propósito operativo | Ejemplo recomendado |
| :--- | :--- | :--- |
| **`#!/bin/bash`** | Indica al kernel el intérprete exacto para ejecutar el archivo | Primera línea obligatoria del script |
| **`#!/usr/bin/env bash`** | Busca `bash` dinámicamente en `$PATH` (útil en entornos multi-distro) | Scripts portables entre RHEL, Debian y macOS |
| **`chmod 755 /usr/local/bin/script.sh`** | Permite ejecución a todos los usuarios y edición solo a `root` | Estándar para utilidades del sistema |
| **`chmod 700 ~/bin/admin.sh`** | Restringe lectura y ejecución al propietario | Scripts personales con lógica sensible |
| **`bash -n script.sh`** | Valida la sintaxis completa sin ejecutar comandos reales (*dry-run* sintáctico) | Verificación previa a producción |

## 2. Variables Posicionales, Entrecomillado y Test Avanzados `[[ ... ]]`

Todo script recibe parámetros desde la línea de comandos a través de **variables posicionales** administradas por Bash. Entender su comportamiento exacto evita errores clásicos cuando un argumento contiene espacios o cuando el usuario omite parámetros obligatorios.

| Variable especial | Significado exacto | Uso típico en administración |
| :--- | :--- | :--- |
| **`$0`** | Nombre o ruta con la que fue invocado el script | Mensajes de ayuda: `Uso: $0 <archivo>` |
| **`$1` .. `$9`, `${10}`** | Primer, segundo y enésimo argumento posicional | Capturar IP objetivo, usuario o ruta origen |
| **`$#`** | Número total de argumentos recibidos | Validar aridad: `if [[ $# -lt 1 ]]; then ...` |
| **`"$@"`** | Todos los argumentos preservando cada uno como elemento independiente | Iterar limpiamente: `for item in "$@"; do` |
| **`"$*"`** | Todos los argumentos concatenados en una única cadena usando `$IFS` | Imprimir todos los parámetros en un log |
| **`$?`** | Código de salida (*exit status*) del último comando ejecutado | Verificar éxito tras `ping`, `grep` o `systemctl` |

En RHEL 9, debes preferir la palabra clave compuesta **`[[ ... ]]`** frente al clásico `[ ... ]` (comando `test`). La sintaxis `[[ ... ]]` es nativa del parser de Bash: no sufre expansión de rutas (*globbing*) accidental, soporta operadores lógicos internos `&&` y `||`, admite coincidencia de patrones (`== *.conf`) y expresiones regulares (`=~`), y tolera variables vacías sin exigir tantos trucos de protección, aunque mantener las variables entrecomilladas (`"$var"`) sigue siendo la mejor práctica profesional.

### Comparadores esenciales en `[[ ... ]]`

- **Archivos y directorios:** `-e "$ruta"` (existe), `-f "$ruta"` (archivo regular), `-d "$ruta"` (directorio), `-L "$ruta"` (enlace simbólico), `-r` / `-w` / `-x` (lectura, escritura, ejecución), `-s "$ruta"` (archivo no vacío).
- **Cadenas de texto:** `-z "$cad"` (longitud cero / vacía), `-n "$cad"` (longitud distinta de cero), `"$a" == "$b"` (igualdad), `"$a" != "$b"` (desigualdad).
- **Enteros aritméticos:** `-eq` (igual), `-ne` (distinto), `-lt` (menor que), `-le` (menor o igual), `-gt` (mayor que), `-ge` (mayor o igual).

## 3. Estructuras de Control: `if/elif/else`, `case`, `for` y `while`

Las bifurcaciones y los bucles permiten que el script reaccione según el estado del sistema operativo. Cuando evalúas múltiples valores discretos para una misma variable (por ejemplo subcomandos como `start`, `stop`, `status` o banderas de examen), **`case`** resulta mucho más limpio y legible que encadenar múltiples `elif`.

```bash
#!/bin/bash
# /usr/local/bin/audit_service.sh — Auditoría de unidad systemd con case y validación de argumentos
set -euo pipefail

if [[ $# -ne 2 ]]; then
    echo "Uso: $0 <servicio> <check|restart|info>" >&2
    exit 2
fi

SERVICIO="$1"
ACCION="$2"

case "$ACCION" in
    check)
        if systemctl is-active --quiet "$SERVICIO"; then
            echo "[OK] El servicio $SERVICIO está activo."
            exit 0
        else
            echo "[FAIL] El servicio $SERVICIO está detenido." >&2
            exit 1
        fi
        ;;
    restart)
        systemctl restart "$SERVICIO"
        echo "[INFO] Reinicio ejecutado sobre $SERVICIO."
        ;;
    info)
        systemctl show "$SERVICIO" -p Id,ActiveState,SubState --no-pager
        ;;
    *)
        echo "Acción inválida: '$ACCION'. Use check, restart o info." >&2
        exit 2
        ;;
esac
```

Para recorrer listas conocidas (direcciones IP, usuarios, archivos `.conf`), el bucle **`for`** es ideal. Cuando necesitas leer la salida de un archivo línea por línea o esperar hasta que una condición se cumpla, utiliza **`while IFS= read -r linea`** evitando que la subshell pierda variables o deforme espacios iniciales y barras invertidas:

```bash
#!/bin/bash
# Lectura segura de un archivo de hosts línea por línea ignorando comentarios
set -uo pipefail

ARCHIVO="${1:-/etc/hosts}"

if [[ ! -f "$ARCHIVO" ]]; then
    echo "Error: no existe el archivo regular $ARCHIVO" >&2
    exit 1
fi

contador=0
while IFS= read -r linea; do
    # Omitir líneas vacías o comentarios que inician con #
    [[ -z "$linea" || "$linea" == \#* ]] && continue
    ((contador++))
    printf "Registro %02d: %s\n" "$contador" "$linea"
done < "$ARCHIVO"

echo "Total de registros válidos procesados: $contador"
```

## 4. Códigos de Salida, Procesamiento de Salidas y `set -euo pipefail`

En Unix/Linux, la salida estándar (`stdout`, descriptor `1`) transporta datos, la salida de error (`stderr`, descriptor `2`) reporta diagnósticos (`>&2`), y el **código de salida** (`exit N`, rango `0..255`) comunica el resultado lógico al proceso padre. Un script sin instrucción `exit` final devuelve el código de retorno del **último comando ejecutado**, lo cual suele causar errores sutiles si el último comando fue un simple `echo` (que siempre devuelve `0` aunque el bloque previo haya fallado).

Para capturar la salida de un comando dentro de una variable se emplea la **sustitución de comandos** moderna **`$(comando)`** (nunca comillas invertidas `` `comando` ``, obsoletas y difíciles de anidar). Asimismo, al evaluar si un patrón existe con `grep -q` dentro de un `if`, no necesitas almacenar texto ni comparar `$?` manualmente: `if grep -q "^PermitRootLogin no" /etc/ssh/sshd_config; then ...` evalúa directamente el código de retorno de `grep`.

El siguiente ejemplo reproduce el patrón clásico de laboratorio **EX200** (`/usr/local/bin/check_net.sh` del laboratorio `lnx-05-bash`), combinando argumentos opcionales, bucle `for`, captura de código de retorno y salida explícita `exit 0/1`:

```bash
#!/bin/bash
# /usr/local/bin/check_net.sh — Comprobación de alcanzabilidad ICMP para RHCSA EX200
set -uo pipefail

# Si se pasan argumentos por CLI los usa; si no, comprueba loopback y puerta de enlace
if [[ $# -gt 0 ]]; then
    TARGETS=("$@")
else
    TARGETS=("127.0.0.1" "192.168.100.1")
fi

fallos=0

for ip in "${TARGETS[@]}"; do
    if ping -c 1 -W 1 "$ip" >/dev/null 2>&1; then
        echo "[UP]   $ip responde correctamente"
    else
        echo "[DOWN] $ip sin respuesta ICMP" >&2
        ((fallos++))
    fi
done

if [[ "$fallos" -eq 0 ]]; then
    exit 0
else
    exit 1
fi
```

Nota un detalle crítico cuando activas `set -e` (*errexit*) junto con `((fallos++))`: en Bash, la expresión aritmética `((0++))` evalúa a `0` (falso aritmético, código de retorno `1`) y provocaría que `set -e` aborte el script en el primer incremento. Por ello, si usas `set -e`, utiliza `((fallos += 1)) || true` o `fallos=$((fallos + 1))`.

## Errores comunes

- **Olvidar permisos `+x` o escribir mal el shebang:** Colocar `# /bin/bash` (sin `!`) o dejar una línea en blanco arriba provoca que el archivo no se ejecute con Bash o falle con `Exec format error`.
- **Confundir `=` con `-eq` o dejar espacios faltantes en `[ ... ]`:** Escribir `if [$a=1]` sin espacios falla porque Bash busca el comando `[1=1]`. Usa siempre `[[ "$a" -eq 1 ]]` para enteros y `[[ "$cad" == "ok" ]]` para texto.
- **Usar `set -e` sin entender las estructuras que lo anulan o disparan:** Expresiones aritméticas que resultan en cero (`((contador++))` cuando parte de `0`) o comandos de verificación dentro de variables (`res=$(grep ...)`) abortan el script inesperadamente si no se manejan con `|| true` o dentro de un `if`.
- **No entrecomillar variables con rutas o argumentos (`$1` en lugar de `"$1"`):** Si un nombre de archivo contiene espacios o está vacío, Bash fragmenta la variable en múltiples argumentos o dispara errores de sintaxis.
- **Escribir los mensajes de error en `stdout` en lugar de `stderr`:** Si otro script consume la salida de tu utilidad mediante un *pipe*, mezclar errores en `stdout` corrompe los datos; envía siempre errores con `>&2`.

## Checklist antes de avanzar

- [ ] Creo scripts en `/usr/local/bin/` con `#!/bin/bash` en la línea 1 y permisos `chmod 755` verificando sintaxis con `bash -n`.
- [ ] Valido argumentos recibidos con `$#`, preservo parámetros con `"$@"` y uso `[[ ... ]]` con comparadores adecuados (`-f`, `-d`, `-eq`, `==`, `-z`).
- [ ] Implemento flujos de decisión con `if/elif/else` y `case`, e itero colecciones y archivos con `for` y `while IFS= read -r`.
- [ ] Controlo los códigos de retorno explícitos (`exit 0`, `exit 1`, `$?`) y comprendo cuándo aplicar `set -euo pipefail`.
