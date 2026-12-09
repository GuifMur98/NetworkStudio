# Archivos, directorios y enlaces en Linux

## Objetivos
- Crear jerarquías de directorios complejas en una sola operación utilizando expansión de llaves y `mkdir -p`.
- Diferenciar el comportamiento técnico entre enlaces duros (*hard links*) y enlaces simbólicos (*symlinks*) frente a borrados o traslados.
- Empaquetar y comprimir estructuras completas de directorios mediante `tar` con compresión `gzip`.
- Validar metadatos de inodos, enlaces y archivos comprimidos desde la línea de comandos.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Crea la ruta `/opt/lab1/docs` junto con las subcarpetas hermanas `logs` y `configs` dentro de `/opt/lab1` utilizando `mkdir -p` (asegurando permisos de escritura con `sudo` si `/opt` pertenece a `root`).
2. Crea el archivo regular `/opt/lab1/docs/info.txt` con contenido descriptivo (por ejemplo `NetworkStudio Linux`) y genera un enlace simbólico en `/opt/lab1/info.link` que apunte a `/opt/lab1/docs/info.txt` mediante `ln -s`.
3. Empaqueta y comprime todo el árbol `/opt/lab1` en el archivo `/tmp/lab1.tar.gz` empleando `tar` con algoritmo `gzip` y verifica su contenido sin extraerlo (`tar -tzf`).

## Verificación
Ejecuta **Evaluar Laboratorio** tras completar las tareas; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `test -L /opt/lab1/info.link && echo OK_LINK` — espera `OK_LINK` *(50 pts)*
- **SRV1**: `ls -lh /tmp/lab1.tar.gz` — espera `lab1.tar.gz` *(50 pts)*

Adicionalmente, puedes comprobar manualmente la integridad del archivo comprimido y el destino del enlace con:
```bash
ls -l /opt/lab1/info.link
tar -tzf /tmp/lab1.tar.gz
```

## Preguntas de repaso
- **¿Qué ocurre con un enlace simbólico si eliminas o renombras el archivo destino?** El *symlink* queda roto (*dangling link*) porque almacena la ruta hacia el archivo y no su número de inodo directo.
- **¿Por qué un enlace duro (*hard link*) no puede cruzar entre distintos sistemas de archivos?** Porque apunta directamente al número de inodo dentro de la tabla de inodos de la misma partición o sistema de archivos.
- **¿Qué ventaja tiene usar `tar -tzf archivo.tar.gz` antes de descomprimir?** Permite inspeccionar la lista de rutas empaquetadas (por ejemplo, validar si son rutas absolutas o relativas) sin sobrescribir archivos existentes en el sistema.
