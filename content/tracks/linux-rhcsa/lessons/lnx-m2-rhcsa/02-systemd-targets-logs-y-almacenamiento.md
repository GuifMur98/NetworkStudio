---
title: "Gestión de Servicios systemd, Targets de Arranque, Logs journald y Procesos"
order: 2
duration: 45
objectives:
  - "Controlar unidades `systemd` (start, enable --now, mask), targets (`multi-user.target` vs `graphical.target`) y timers."
  - "Consultar registros de kernel/servicios con `journalctl` persistente y ajustar prioridades `nice`/`renice`."
  - "Diagnosticar fallos de servicios y arranque en Enterprise Linux (Rocky 9 / Ubuntu 24.04)."
examTopics: ["RHCSA-2.1", "RHCSA-2.2"]
lab: "lnx-11-systemd-targets"
quiz:
  - q: "¿Qué diferencia hay entre 'systemctl disable nginx' y 'systemctl mask nginx'?"
    options:
      - "disable quita el inicio automático en el boot pero permite arrancarlo manualmente o por dependencia; mask enlaza la unidad a /dev/null impidiendo cualquier arranque"
      - "mask desinstala el paquete RPM"
      - "disable borra /etc/nginx"
      - "Son exactamente iguales"
    answer: 0
    explain: "Mask bloquea por completo un servicio (crea symlink a /dev/null) para evitar que otro socket o dependencia lo inicie por error."
  - q: "¿Qué comando muestra únicamente los registros de errores desde el arranque actual del servicio sshd en journald?"
    options:
      - "journalctl -u sshd -b -p err"
      - "cat /etc/systemd/sshd.conf"
      - "systemctl status --all"
      - "dmesg --delete"
    answer: 0
    explain: "-u filtra unidad, -b limita al boot actual y -p err filtra prioridad error o superior."
  - q: "¿Cómo cambia el target por defecto de servidor Linux a modo texto multiusuario sin entorno gráfico?"
    options:
      - "systemctl set-default multi-user.target"
      - "init 0"
      - "grubby --remove-kernel"
      - "chmod 000 /usr/bin/X"
    answer: 0
    explain: "'multi-user.target' equivale al clásico runlevel 3 de servidor CLI (sin GUI)."
  - q: "¿Qué rango válido acepta la prioridad de planificación CPU 'nice' en Linux y qué valor da MAYOR prioridad?"
    options:
      - "-20 a +19, donde -20 tiene la máxima prioridad de CPU y +19 la mínima"
      - "0 a 100, donde 100 es máxima"
      - "-10 a +10 únicamente"
      - "1 a 10 donde 10 es máxima"
    answer: 0
    explain: "Cuanto menor (más negativo, hasta -20) es el valor nice, mayor prioridad recibe del planificador CFS; solo root puede asignar valores negativos."
---
## Para qué sirve este tema

Cuando un servicio web o base de datos no arranca tras un reinicio o un proceso desbocado consume el 100% de CPU, dominar **`systemd`** y **`journalctl`** distingue a un administrador senior capaz de recuperar producción en minutos.

## 1. Ciclo de Vida de Unidades `systemd`

```bash
sudo systemctl enable --now nginx
sudo systemctl status nginx
sudo systemctl is-enabled nginx
sudo systemctl mask postfix
sudo systemctl get-default
sudo systemctl set-default multi-user.target
```

## 2. Investigación Rápida con `journalctl` y Prioridades

```bash
journalctl -u sshd -u firewalld --since "1 hour ago" -p warning
nice -n 10 tar -czf /backup/logs.tar.gz /var/log
renice -n -5 -p 1420
```

Para hacer **persistentes** los logs de `journald` entre reinicios: crea el directorio `/var/log/journal` (o configura `Storage=persistent` en `/etc/systemd/journald.conf` + `systemctl restart systemd-journald`).

## Errores comunes

- Usar `systemctl enable` sin `--now` creyendo que el servicio ya arrancó en la sesión actual.
- Olvidar crear `/var/log/journal` en distribuciones que almacenan logs solo en `/run/log/journal` (RAM volátil).

## Checklist antes de avanzar

- [ ] Distinguir `stop`, `disable` y `mask` en `systemd`.
- [ ] Filtrar logs por unidad, tiempo (`--since`), boot (`-b`) y prioridad (`-p err`).
- [ ] Ajustar prioridades CPU con `nice` / `renice` dentro del rango `-20..+19`.
