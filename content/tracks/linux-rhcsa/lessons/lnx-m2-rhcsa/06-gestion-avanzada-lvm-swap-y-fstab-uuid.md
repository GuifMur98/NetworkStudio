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
## Crecimiento Sin Downtime y Montajes Persistentes
En el examen RHCSA EX200 casi siempre debes ampliar un volumen lógico lleno sin perder datos ni romper el arranque:
```bash
# Extender LV existente añadiendo 300 MB + redimensionar filesystem en caliente:
lvextend -r -L +300M /dev/vg_corp/lv_datos
# O llevarlo a un tamaño total exacto de 800 MB:
lvextend -r -L 800M /dev/vg_corp/lv_datos
```

## Configuración de Swap Persistente
```bash
lvcreate -n lv_swap -L 256M vg_corp
mkswap /dev/vg_corp/lv_swap
UUID=$(blkid -s UUID -o value /dev/vg_corp/lv_swap)
echo "UUID=${UUID} none swap defaults 0 0" >> /etc/fstab
swapon -a
swapon --show
```

## Regla de Oro para `/etc/fstab`
Siempre usa `UUID=` (o `/dev/mapper/...` en LVM), recarga systemd (`systemctl daemon-reload`) y ejecuta **`mount -a`** comprobando salida vacía antes de dar el servidor por terminado.
