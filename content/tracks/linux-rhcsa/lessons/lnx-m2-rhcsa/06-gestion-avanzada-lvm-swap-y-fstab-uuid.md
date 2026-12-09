---
title: "Extensión de Volúmenes en Caliente, Swap LVM y Montajes Persistentes fstab"
order: 6
duration: 40
objectives:
  - "Extender Logical Volumes y su filesystem (`lvextend -r`, `xfs_growfs`, `resize2fs`) en vivo sin desmontar el servicio."
  - "Crear, activar y hacer persistentes particiones o volúmenes de intercambio **Swap** (`mkswap`, `swapon`)."
  - "Configurar `/etc/fstab` utilizando `UUID=` y validar sintaxis con `mount -a` antes de reiniciar."
examTopics: ["RHCSA-LVM-Extend", "Swap", "fstab-UUID"]
lab: "lnx-26-extender-lv-swap-fstab"
quiz:
  - q: "¿Qué flag de `lvextend` redimensiona simultáneamente el volumen lógico y su sistema de archivos XFS o ext4 subyacente en un solo paso?"
    options:
      - "`-r` (`--resizefs`), por ejemplo `lvextend -r -L +500M /dev/vg/lv`"
      - "`-d`"
      - "`-f` únicamente"
      - "`--zero`"
    answer: 0
    explain: "`lvextend -r` invoca automáticamente `xfs_growfs` o `resize2fs`, evitando errores de olvido."
  - q: "¿Por qué XFS permite crecer en caliente (`xfs_growfs`) pero NO reducirse de tamaño sin respaldo y recreación?"
    options:
      - "La estructura interna de grupos de asignación de XFS no soporta shrink en vivo; solo ext4 permite reducir desmontado (`resize2fs` tras `e2fsck`)"
      - "Porque XFS es solo de lectura"
      - "Porque LVM prohíbe reducir LVs"
      - "Porque `mount -a` borra XFS"
    answer: 0
    explain: "Es una pregunta clásica de examen RHCSA: XFS no soporta shrink; ext4 sí soporta reducir offline en orden `e2fsck -> resize2fs -> lvreduce`."
  - q: "¿Qué orden exacto debe ejecutarse tras editar `/etc/fstab` en distribuciones RHEL/Ubuntu modernas con systemd?"
    options:
      - "`systemctl daemon-reload && mount -a` verificando código de retorno cero"
      - "Reiniciar directamente sin comprobar nada"
      - "`rm /etc/fstab`"
      - "`mkfs.xfs -f` sobre el volumen ya montado"
    answer: 0
    explain: "Un error tipográfico en `/etc/fstab` provoca que Linux caiga en Emergency Mode al arrancar."
  - q: "¿Cómo obtiene un administrador el UUID estable de un dispositivo o swap recién formateado?"
    options:
      - "`blkid /dev/vg_corp/lv_swap` o `lsblk -f`"
      - "`uname -r`"
      - "`ip link show`"
      - "`ss -tulpn`"
    answer: 0
    explain: "El UUID impreso por `blkid` evita problemas cuando los nombres `/dev/sdX` cambian de orden tras añadir discos."
---
## Para qué sirve este tema

En producción y en el examen **RHCSA EX200**, rara vez basta con crear almacenamiento desde cero: casi siempre deberás **ampliar un Logical Volume existente** cuando se llena sin interrumpir el servicio, agregar **memoria de intercambio (Swap)** persistente sobre LVM y garantizar que todo punto de montaje sobreviva a cualquier reinicio sin enviar al servidor a *Emergency Mode* por un error tipográfico en `/etc/fstab`.

## 1. Extensión en Caliente y Diferencias entre XFS y ext4

Una de las mayores fortalezas de LVM es redimensionar volúmenes lógicos montados. Sin embargo, no basta con agrandar el LV con `lvextend`: también es obligatorio expandir el sistema de archivos que vive encima para que el sistema operativo vea el espacio adicional (`df -h`). Utilizar el flag **`-r` (`--resizefs`)** automatiza ambos pasos invocando `xfs_growfs` o `resize2fs` según el formato detectado.

| Operación | Sistema de archivos **XFS** | Sistema de archivos **ext4** |
| :--- | :--- | :--- |
| **Crecer en caliente (montado)** | Sí (`xfs_growfs /punto_montaje` o `lvextend -r`) | Sí (`resize2fs /dev/vg/lv` o `lvextend -r`) |
| **Reducir tamaño (*shrink*)** | **No soportado** (exige respaldo, recrear y restaurar) | Sí, pero **únicamente desmontado** (`umount` obligatorio) |
| **Verificación de integridad** | `xfs_repair` (desmontado) | `e2fsck -f` (obligatorio antes de reducir) |

Ten mucho cuidado con la sintaxis de `lvextend`: **`-L +300M`** suma 300 MiB al tamaño actual, mientras que **`-L 800M`** (sin `+`) fija el tamaño total final en 800 MiB. Si el Volume Group se quedó sin extents libres, primero inicializa un nuevo disco/partición con `pvcreate`, incorpóralo al grupo con `vgextend vg_corp /dev/vdc1` y luego extiende el volumen:

```bash
# 1. Añadir nuevo PV al VG existente si falta espacio
sudo vgextend vg_corp /dev/vdc1

# 2. Sumar 300 MiB al LV y redimensionar el filesystem en caliente
sudo lvextend -r -L +300M /dev/vg_corp/lv_datos

# 3. O llevar el LV exactamente a 800 MiB totales (o usar todo el espacio libre)
sudo lvextend -r -L 800M /dev/vg_corp/lv_datos
sudo lvextend -r -l +100%FREE /dev/vg_corp/lv_datos

# Verificar nuevo tamaño en bloque y en filesystem montado
lvs /dev/vg_corp/lv_datos
df -hT /datos
```

Si alguna vez necesitas **reducir** un volumen **ext4**, sigue estrictamente el orden inverso (`umount` -> `e2fsck -f` -> `resize2fs /dev/vg/lv 400M` -> `lvreduce -L 400M /dev/vg/lv` -> `mount`), o usa `lvreduce -r -L 400M` con el volumen desmontado para evitar recortar el LV por debajo del tamaño del sistema de archivos y corromper los datos.

## 2. Memoria de Intercambio (Swap) sobre LVM

El espacio **Swap** actúa como respaldo de memoria virtual cuando la RAM física se satura o para páginas inactivas. En lugar de crear particiones rígidas, conviene alojar el swap en un Logical Volume dedicado (`lv_swap`), inicializar su firma con `mkswap`, activarlo con `swapon` y persistirlo en `/etc/fstab`. Si existen múltiples áreas de swap, puedes controlar cuál se usa primero mediante la opción de montaje `pri=10` (mayor número equivale a mayor prioridad):

```bash
# Crear LV de swap, formatear y obtener su UUID estable
sudo lvcreate -n lv_swap -L 512M vg_corp
sudo mkswap /dev/vg_corp/lv_swap
UUID=$(sudo blkid -s UUID -o value /dev/vg_corp/lv_swap)

# Persistir en /etc/fstab y activar sin reiniciar
echo "UUID=${UUID} none swap defaults,pri=10 0 0" | sudo tee -a /etc/fstab
sudo systemctl daemon-reload
sudo swapon -a
swapon --show
free -h
```

## 3. Persistencia en `/etc/fstab` mediante `UUID` y Validación

Referenciar discos por nombres como `/dev/sdb1` es riesgoso porque el kernel puede renumerar dispositivos SATA/SCSI/NVMe al agregar o quitar hardware. Usar **`UUID=`** (obtenido con `blkid` o `lsblk -f`) o rutas `/dev/mapper/vg-lv` garantiza un montaje determinista en cada arranque.

Cada línea de `/etc/fstab` consta de 6 columnas: dispositivo (`UUID=...`), punto de montaje (`/datos`), tipo de sistema de archivos (`xfs`, `ext4`, `swap`), opciones (`defaults`, `_netdev`), volcado `dump` (`0`) y orden de chequeo `fsck` (`0` en XFS/swap, `2` en particiones ext4 no raíz). Siempre que modifiques `/etc/fstab` en sistemas con `systemd`, recarga los generadores y prueba todos los montajes **antes de reiniciar**:

```bash
sudo systemctl daemon-reload
sudo mount -a
sudo findmnt --verify
```

Si `mount -a` termina silenciosamente con código de salida `0` y `findmnt --verify` no reporta advertencias críticas, el sistema arrancará limpiamente.

## Errores comunes

- Extender un volumen con `lvextend -L +500M` olvidando `-r`, dejando el LV más grande pero el sistema de archivos con el mismo tamaño lleno en `df -h`.
- Intentar reducir un sistema de archivos XFS o ejecutar `lvreduce` sin reducir antes ext4, destruyendo el superbloque.
- Usar nombres volátiles `/dev/sdX` en `/etc/fstab` o cometer un error tipográfico en el `UUID` sin ejecutar `mount -a` antes de reiniciar.
- Olvidar `systemctl daemon-reload` tras editar `/etc/fstab` en RHEL 9, lo que mantiene en caché las unidades `.mount` generadas previamente.

## Checklist antes de avanzar

- [ ] Extiendo volúmenes en caliente con `lvextend -r -L +<tamaño>` o `-l +100%FREE` y verifico con `df -hT`.
- [ ] Distingo que XFS solo crece en vivo mientras que ext4 soporta reducción únicamente desmontado (`e2fsck` previo).
- [ ] Creo, activo y persisto volúmenes Swap usando `mkswap`, `UUID=` y `swapon -a` / `swapon --show`.
- [ ] Valido toda edición de `/etc/fstab` con `systemctl daemon-reload`, `mount -a` y `findmnt --verify`.
