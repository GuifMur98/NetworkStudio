---
title: "GNU/Linux & RHCSA EX200 · Administración Avanzada (Rocky Linux 9 / Ubuntu)"
order: 9
category: "Sistemas Operativos"
description: "Manual completo de preparación RHCSA EX200: systemd, logs con journald/rsyslog, tareas cron/at, gestión de paquetes dnf/rpm, redes con nmcli, firewalld, SSH por clave y Podman."
readTimeMinutes: 40
---

# Manual Técnico: Administración Linux & Preparación RHCSA EX200

## 1. Servicios `systemd`, Targets y Arranque

```bash
# Gestionar servicios y comprobar estado
sudo systemctl enable --now nginx
sudo systemctl restart sshd
sudo systemctl status firewalld --no-pager

# Targets equivalentes a runlevels (graphical.target vs multi-user.target)
systemctl get-default
sudo systemctl set-default multi-user.target
```

---

## 2. Logs (`journald` y `rsyslog`) y Hora (`chrony`)

```bash
# Filtrar logs por servicio y prioridad desde el arranque actual
journalctl -u sshd -p err -b
journalctl --since "1 hour ago"

# Sincronización NTP con chronyd
chronyc sources -v
timedatectl set-timezone America/Mexico_City
```

---

## 3. Redes con NetworkManager (`nmcli`) y Firewall (`firewalld`)

```bash
# Asignar IP estática, gateway y DNS con nmcli sin editar archivos manualmente
sudo nmcli con mod "eth0" ipv4.addresses 10.10.10.50/24 \
  ipv4.gateway 10.10.10.1 ipv4.dns "8.8.8.8 1.1.1.1" ipv4.method manual
sudo nmcli con up "eth0"

# Abrir puertos permanentes en firewalld
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-port=8080/tcp
sudo firewall-cmd --reload
sudo firewall-cmd --list-all
```

---

## 4. Tareas Programadas (`cron` y `at`), Software (`dnf`) y Podman

```bash
# Crontab: ejecutar respaldo cada día a las 02:30 AM
# 30 2 * * * /usr/local/bin/backup_configs.sh

# Gestión de software RHEL / Rocky Linux 9
sudo dnf install -y tcpdump nmap-ncat podman
rpm -qf /usr/sbin/sshd

# Contenedores sin daemon root con Podman
podman pull docker.io/library/nginx:alpine
podman run -d --name web-lab -p 8080:80 nginx:alpine
podman ps
```
