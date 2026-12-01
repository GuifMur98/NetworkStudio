### Hora del sistema, chrony y perfiles tuned
Sincroniza reloj NTP con chronyc, ajusta zona horaria con timedatectl y optimiza rendimiento con tuned.

#### Comandos clave
```bash
sudo timedatectl set-timezone UTC
sudo tuned-adm profile virtual-guest 2>/dev/null || true
```
