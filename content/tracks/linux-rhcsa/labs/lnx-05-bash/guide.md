# Scripting en Bash: condicionales, bucles y argumentos

## Objetivos
- Escribir un script en Bash con encabezado *shebang* (`#!/bin/bash`) ubicado en `/usr/local/bin/`.
- Implementar iteraciones `for` y evaluación de códigos de retorno (`$?` o `&&`/`||`) sobre pruebas ICMP con `ping`.
- Asignar permisos de ejecución (`+x`) y controlar el código de salida del script (`exit`).

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Crea el script `/usr/local/bin/check_net.sh` iniciando estrictamente en la primera línea con `#!/bin/bash` y otórgale permisos de ejecución (`chmod +x`).
2. Dentro del script, implementa un bucle `for` que recorra una lista de direcciones (por ejemplo `127.0.0.1` o la IP objetivo pasada por argumento) ejecutando `ping -c 1 -W 1` y mostrando si cada destino responde (`UP`) o no (`DOWN`), finalizando con código de salida apropiado (`exit 0` si tuvo éxito o `exit 1` si falló).

## Verificación
Ejecuta **Evaluar Laboratorio** tras crear y probar el script; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `test -x /usr/local/bin/check_net.sh && head -n 1 /usr/local/bin/check_net.sh` — espera `#!/bin/bash` *(100 pts)*

Prueba también su ejecución directa e inspecciona el código de salida:
```bash
/usr/local/bin/check_net.sh
echo $?
```

## Preguntas de repaso
- **¿Por qué es imprescindible colocar `#!/bin/bash` en la primera línea de un script?** Porque el kernel lee el *shebang* al ejecutar el binario para saber qué intérprete (`/bin/bash` en lugar de `/bin/sh`) debe procesar las instrucciones del archivo.
- **¿Qué indica un código de salida (`$?`) igual a `0` frente a un valor distinto de cero en Bash?** `0` indica ejecución exitosa sin errores, mientras que cualquier entero entre `1` y `255` señala un fallo o condición anómala.
- **¿Qué diferencia existe entre `<<EOF` y `<<'EOF'` en un *here-document*?** Con comillas simples (`<<'EOF'`), Bash desactiva la expansión de variables (`$ip`, `$?`) al escribir el archivo, evitando que se evalúen antes de guardar el script.
