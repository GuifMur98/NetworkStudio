# Solución — Simulacro Integrador RHCSA EX200: Identidades, SGID, Cron y Hostname

## 1. Configuración integral en `EX200-NODE1`

En un escenario integrador tipo **EX200**, cada requisito debe quedar configurado de forma persistente y siguiendo exactamente los identificadores solicitados. Primero fijamos el nombre de host FQDN con `hostnamectl` (que actualiza `/etc/hostname` y persiste al reiniciar). Luego creamos el grupo **`sysadmins`** con **GID `3500`** y damos de alta a `natasha` y `harry` como miembros secundarios mediante `-G`. Para el directorio compartido `/home/shared_ex200`, aplicamos **`chmod 2770`** (bit **SGID = `2`**) de modo que cualquier archivo creado por `natasha` o `harry` herede automáticamente el grupo `sysadmins`. Finalmente, registramos la tarea programada en el `crontab` de `natasha` a las `14:23` horas todos los días.

```bash
# 1. Establecer hostname persistente y validar conectividad hacia R-GW y NODE2
sudo hostnamectl set-hostname node1.lab.example.com
ping -c 2 172.25.250.254
ping -c 2 172.25.250.11

# 2. Crear grupo con GID fijo 3500 y usuarios pertenecientes a sysadmins
sudo groupadd -g 3500 sysadmins
sudo useradd -m -G sysadmins natasha
sudo useradd -m -G sysadmins harry

# 3. Configurar directorio colaborativo con herencia automática de grupo (SGID 2770)
sudo mkdir -p /home/shared_ex200
sudo chown root:sysadmins /home/shared_ex200
sudo chmod 2770 /home/shared_ex200

# 4. Programar tarea cron diaria a las 14:23 para el usuario natasha y asegurar crond/cron activo
echo "23 14 * * * /bin/echo EX200-CRON-OK" | sudo crontab -u natasha -
sudo systemctl enable --now cron 2>/dev/null || sudo systemctl enable --now crond
```

## 2. Validación de resultados estilo evaluador EX200

```bash
hostnamectl --static
getent group sysadmins
id natasha && id harry
stat -c '%a %G' /home/shared_ex200
sudo crontab -u natasha -l
```
