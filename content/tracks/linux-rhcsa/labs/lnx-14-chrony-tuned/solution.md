# Solución — Hora del sistema, chrony y perfiles tuned

## Comandos completos (`SRV1`)

```bash
sudo timedatectl set-timezone UTC
sudo timedatectl set-ntp true 2>/dev/null || true
sudo tuned-adm profile virtual-guest 2>/dev/null || true
```

*(Opcional si se requiere zona horaria específica para México y consulta de fuentes `chrony`)*:
```bash
# sudo timedatectl set-timezone America/Mexico_City
chronyc tracking 2>/dev/null || true
chronyc sources -v 2>/dev/null || true
```

## Explicación técnica
- `sudo timedatectl set-timezone UTC` actualiza de forma atómica el enlace simbólico `/etc/localtime` apuntando a `/usr/share/zoneinfo/UTC`, evitando inconsistencias en registros cronológicos y sistemas distribuidos.
- `timedatectl set-ntp true` habilita la sincronización automática de reloj mediante `systemd-timesyncd` o `chronyd` según el demonio activo en el host.
- `sudo tuned-adm profile virtual-guest` aplica parámetros `sysctl` y de disco recomendados para huéspedes virtualizados (como los nodos Linux dentro de GNS3/KVM); en sistemas donde `tuned` no viene preinstalado, la guarda evita abortar el flujo de configuración.

## Verificación esperada
```bash
timedatectl show -p Timezone
# Timezone=UTC

timedatectl
#                Local time: ... UTC
#                 Time zone: UTC (UTC, +0000)
# System clock synchronized: yes
```
