---
title: "Sistemas de Archivos (XFS, ext4, VFAT), fstab UUID, NFS/AutoFS, IPv6 nmcli y Flatpak"
order: 14
duration: 50
objectives:
  - "Formatear, montar persistentemente por UUID/LABEL y redimensionar en caliente sistemas de archivos XFS, ext4 y VFAT en RHEL 9."
  - "Desplegar exportaciones NFSv4 y montajes automáticos bajo demanda con AutoFS (mapas directos e indirectos/comodín)."
  - "Configurar direccionamiento IPv6 persistente con `nmcli` + `/etc/hosts` y administrar aplicaciones aisladas mediante repositorios y paquetes Flatpak."
examTopics: ["EX200-5.1", "EX200-5.2", "EX200-5.3", "EX200-6.5", "EX200-7.1"]
lab: "lnx-16-nfs-autofs"
quiz:
  - q: "Después de ampliar un volumen lógico LVM con `lvextend`, ¿qué herramienta redimensiona un sistema de archivos **XFS** montado (nota: XFS NO soporta reducción)?"
    options:
      - "`resize2fs /dev/vg_data/lv_app`"
      - "`xfs_growfs /punto/de/montaje`"
      - "`mkfs.xfs -f /dev/vg_data/lv_app`"
      - "`fsck.xfs --expand`"
    answer: 1
    explain: "`xfs_growfs` expande en línea sistemas de archivos XFS apuntando a su punto de montaje (o usa `lvextend -r` para hacerlo automáticamente); `resize2fs` corresponde a ext4."
  - q: "¿Por qué se recomienda identificar particiones en `/etc/fstab` mediante `UUID=` en lugar de nombres de dispositivo como `/dev/sdb1`?"
    options:
      - "Porque `/dev/sdb1` puede cambiar de letra tras reiniciar si se añaden o reordenan discos en el bus SCSI/NVMe, mientras el UUID permanece invariable."
      - "Porque UUID cifra automáticamente el disco con LUKS."
      - "Porque XFS no admite dispositivos `/dev/sd*`."
      - "Porque `mount -a` ignora entradas que empiecen por `UUID=`."
    answer: 0
    explain: "Los nombres de kernel (`/dev/sda`, `/dev/sdb`) dependen del orden de detección; el UUID grabado en la cabecera del sistema de archivos garantiza montajes deterministas."
  - q: "En AutoFS, ¿qué diferencia operativa existe entre un mapa **indirecto** (`/-` NO usado) y un mapa **directo** (`/-` en `auto.master`)?"
    options:
      - "El mapa indirecto gestiona subdirectorios bajo un directorio padre exclusivo de AutoFS (ej. `/mnt/shares/datos`), mientras el mapa directo monta una ruta absoluta exacta (ej. `/opt/proyectos`)."
      - "El mapa directo solo funciona con discos USB VFAT."
      - "El mapa indirecto no permite el parámetro `-fstype=nfs`."
      - "AutoFS desmonta únicamente mapas directos y nunca indirectos."
    answer: 0
    explain: "Un mapa indirecto toma control de todo el directorio base indicado en `auto.master`; el mapa directo (`/-`) permite montar puntos individuales sin ocultar otros archivos del directorio padre."
  - q: "¿Qué comando añade el repositorio oficial Flathub en RHEL 9 e instala una aplicación gráfica o CLI empaquetada como Flatpak?"
    options:
      - "`dnf install --flatpak flathub`"
      - "`flatpak remote-add --if-not-exists flathub https://flathub.org/repo/flathub.flatpakrepo` seguido de `flatpak install flathub <app>`"
      - "`rpm -Uvh https://flathub.org/repo`"
      - "`podman pull flathub/<app>`"
    answer: 1
    explain: "EX200 incluye gestión de paquetes Flatpak: registrar remotos con `flatpak remote-add`, listar con `flatpak remotes`/`search`, e instalar/actualizar con `flatpak install` y `flatpak update`."
---
## Para qué sirve este tema

Los sistemas empresariales RHEL 9 combinan almacenamiento local (**XFS** por defecto, **ext4** cuando se requiere reducción y **VFAT** para particiones EFI/intercambio), almacenamiento compartido en red (**NFSv4 + AutoFS** bajo demanda para evitar bloqueos en el arranque), pila dual **IPv4/IPv6** administrada vía **NetworkManager (`nmcli`)** y paquetería aislada **Flatpak** junto a `dnf`/`rpm`. Este bloque consolida los objetivos oficiales **EX200 5.x, 6.5 y 7.1**.

## Sistemas de Archivos: XFS vs. ext4 vs. VFAT y `/etc/fstab`

| Sistema de Archivos | Comando de Creación | Redimensionado | Características clave EX200 |
| :--- | :--- | :--- | :--- |
| **XFS** (Default RHEL) | `mkfs.xfs /dev/vg/lv` | Crecimiento online: **`xfs_growfs /mnt/dir`** (NO se puede reducir) | Máximo rendimiento con archivos grandes y alto paralelismo E/S |
| **ext4** | `mkfs.ext4 /dev/vg/lv` | Crecimiento online y reducción **offline** (`umount` + `e2fsck -f` + `resize2fs`) | Único de los dos estándar que soporta encoger tamaño sin recrear datos |
| **VFAT (FAT32)** | `mkfs.vfat /dev/sdX1` | No soportado online | Obligatorio para particiones **ESP (`/boot/efi`)** e intercambio multiplataforma |

Para hacer persistente cualquier montaje en **`/etc/fstab`**, obtén el UUID real con **`blkid /dev/vg01/lv_datos`**, añade la línea en `/etc/fstab` y **prueba siempre antes de reiniciar** con `mount -a` y `findmnt --verify`.

```text
# Ejemplo /etc/fstab usando UUID y opciones seguras
UUID=8f4a21c0-3b1d-4d22-91a0-7b31a5f42210  /srv/datos  xfs  defaults,_netdev  0  0
```

## NFSv4 y AutoFS (Mapas Directos, Indirectos y Comodín `*`)

Montar recursos NFS en `/etc/fstab` puede ralentizar o colgar el arranque si el servidor remoto está caído. **AutoFS (`autofs`)** resuelve esto montando el recurso automáticamente **solo cuando un usuario accede al directorio** y desmontándolo tras un periodo de inactividad:

1. **En el servidor NFS:** instalar `nfs-utils`, definir `/srv/publico 10.60.2.0/24(rw,sync)` en `/etc/exports`, ejecutar `exportfs -rav`, habilitar `nfs-server` y abrir los servicios `nfs`, `rpc-bind` y `mountd` en `firewalld`.
2. **En el cliente con AutoFS:** instalar `autofs`, declarar el mapa maestro en `/etc/auto.master.d/<nombre>.autofs`:
   - **Mapa indirecto:** `/home/remotos /etc/auto.remotos` + `* -fstype=nfs4,rw 10.60.2.10:/srv/homes/&` (el comodín `&` sustituye automáticamente el nombre del subdirectorio accedido, ideal para *roaming home directories*).
   - **Mapa directo:** `/- /etc/auto.direct` + `/opt/proyecto -fstype=nfs4,rw 10.60.2.10:/srv/proyecto`.

```bash
# Cliente AutoFS con mapa indirecto y comodín para directorios personales
echo "/rhome /etc/auto.rhome" | sudo tee /etc/auto.master.d/rhome.autofs
echo "* -fstype=nfs4,rw,sec=sys 10.60.2.10:/srv/rhome/&" | sudo tee /etc/auto.rhome
sudo systemctl enable --now autofs
ls -la /rhome/alumna
```

## Configuración de Red IPv6 con `nmcli` y Resolución `/etc/hosts`

En EX200, además de IPv4, suele solicitarse configurar una interfaz con **IPv6 estático**, gateway IPv6 y DNS sin reiniciar el servidor, junto con entradas estáticas en `/etc/hosts`:

```bash
# Asignar dirección IPv6 estática, gateway y DNS sobre conexión existente
sudo nmcli connection modify ens3 \
  ipv6.addresses 2001:db8:60::10/64 \
  ipv6.gateway 2001:db8:60::1 \
  ipv6.dns 2001:db8:60::53 \
  ipv6.method manual

sudo nmcli connection up ens3
ip -6 addr show ens3
ping -6 -c 3 2001:db8:60::1
```

## Gestión de Paquetes y Repositorios Flatpak

RHEL 9 incorpora **Flatpak** dentro de los objetivos oficiales de administración de software para ejecutar aplicaciones en *sandbox* independientes de las librerías RPM del sistema base:

```bash
# Instalar soporte Flatpak si no está presente
sudo dnf install -y flatpak

# Registrar repositorio remoto (por ejemplo un repo interno o Flathub)
sudo flatpak remote-add --if-not-exists labrepo https://repo.lab.local/flatpak/labrepo.flatpakrepo
flatpak remotes

# Buscar, instalar, verificar y actualizar aplicaciones Flatpak
flatpak search editor
sudo flatpak install -y labrepo org.gnome.TextEditor
flatpak list
flatpak run org.gnome.TextEditor
```

## Errores comunes

- **Reiniciar tras editar `/etc/fstab` sin ejecutar `mount -a`:** un error tipográfico en el UUID o las opciones impide que el sistema arranque normalmente y lo deja en *Emergency Mode*.
- **Intentar reducir un sistema de archivos XFS:** XFS no soporta reducción (*shrink*); si necesitas reducir un LV con XFS debes respaldar los datos, destruir y recrear el LV más pequeño con `mkfs.xfs`, y restaurar.
- **Olvidar el parámetro `_netdev` en montajes de red dentro de `/etc/fstab` (o no usar AutoFS):** systemd intenta montar el recurso antes de inicializar NetworkManager.
- **Confundir `ipv6.method auto` con `manual` en `nmcli`:** si configuras `ipv6.addresses` dejando `ipv6.method` en `ignore` o `disabled`, NetworkManager no aplicará la IPv6 estática al reactivar la conexión.

## Checklist antes de avanzar

- [ ] Creo y monto de forma persistente (`UUID=`) sistemas **XFS**, **ext4** y **VFAT**, probando siempre con `mount -a` y `findmnt --verify`.
- [ ] Expando sistemas XFS (`xfs_growfs`) y redimensiono ext4 (`resize2fs` / `lvextend -r`).
- [ ] Configuro servidores **NFSv4** y clientes **AutoFS** con mapas indirectos, directos y comodines (`*` / `&`).
- [ ] Configuro IPv6 estático con `nmcli` y gestiono repositorios y paquetes con `flatpak`.
