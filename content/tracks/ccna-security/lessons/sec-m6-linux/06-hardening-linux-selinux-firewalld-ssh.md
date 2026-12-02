---
title: "Hardening de Servidores Linux Enterprise: SSH Ed25519, firewalld y SELinux"
order: 6
duration: 45
objectives:
  - "Endurecer el demonio OpenSSH deshabilitando root login y autenticación por contraseña usando claves Ed25519."
  - "Gestionar zonas y rich-rules en firewalld con persistencia permanente en servidor Linux."
  - "Comprender cómo SELinux (Enforcing/Permissive y contextos) contiene servicios comprometidos."
examTopics: ["SEC-6.1", "SEC-6.2"]
lab: "sec-19-linux-firewalld"
quiz:
  - q: "¿Qué combinación en /etc/ssh/sshd_config impide accesos por contraseña directa de root forzando clave pública?"
    options:
      - "PermitRootLogin no y PasswordAuthentication no (tras validar PubkeyAuthentication yes)"
      - "PermitEmptyPasswords yes"
      - "X11Forwarding yes"
      - "Protocol 1"
    answer: 0
    explain: "Antes de desactivar PasswordAuthentication debes probar que tu clave pública (~/.ssh/authorized_keys) inicia sesión correctamente."
  - q: "En firewalld, ¿por qué una regla añadida con '--permanent' no aplica inmediatamente hasta ejecutar '--reload'?"
    options:
      - "Porque firewalld separa la configuración en tiempo de ejecución (runtime) de la configuración permanente en XML"
      - "Porque requiere reiniciar el kernel"
      - "Porque solo funciona con iptables legacy"
      - "Porque firewalld guarda en SQLite"
    answer: 0
    explain: "Usa '--permanent' + 'firewall-cmd --reload' (o aplica también en runtime sin --permanent y luego --runtime-to-permanent)."
  - q: "¿Qué modo de SELinux bloquea acciones fuera de contexto generando registros AVC en audit.log, frente al modo que solo registra sin bloquear?"
    options:
      - "Enforcing bloquea y registra; Permissive solo registra avisos sin bloquear"
      - "Disabled bloquea todo"
      - "Permissive cierra SSH"
      - "Enforcing desactiva el firewall"
    answer: 0
    explain: "Durante diagnóstico puedes revisar audit.log o probar temporalmente Permissive, corrigiendo luego contextos con restorecon/semanage en vez de deshabilitar SELinux."
  - q: "¿Qué comando de firewalld permite habilitar el servicio HTTPS únicamente para una subred de gestión específica?"
    options:
      - "firewall-cmd --add-rich-rule='rule family=ipv4 source address=10.10.99.0/24 service name=https accept' --permanent"
      - "chmod 777 /etc/firewalld"
      - "sysctl -w net.ipv4.ip_forward=0"
      - "ss -tulpn"
    answer: 0
    explain: "Las rich rules de firewalld ofrecen filtrado granular por IP origen, puerto, rate-limit y logging."
---
## Para qué sirve este tema

En toda topología segura de red, los servidores bastión, colectores syslog, DNS o servidores web corren sobre **Linux**. Un servidor Linux mal endurecido con SSH expuesto y firewall apagado anula toda la seguridad de red perimetral.

## 1. Endurecimiento de OpenSSH (`/etc/ssh/sshd_config.d/99-hardening.conf`)

```bash
ssh-keygen -t ed25519 -C "noc-admin@networkstudio"
```

```text
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
ClientAliveInterval 300
ClientAliveCountMax 2
```

*(Valida sintaxis antes de recargar: `sudo sshd -t && sudo systemctl reload sshd`)*.

## 2. Firewall Local con `firewalld` y SELinux

```bash
sudo firewall-cmd --get-active-zones
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-rich-rule='rule family="ipv4" source address="10.10.99.0/24" service name="ssh" accept'
sudo firewall-cmd --reload
sudo firewall-cmd --list-all
```

```bash
getenforce
ls -Z /var/www/html
sudo restorecon -Rv /var/www/html
```

## Errores comunes

- Poner `PasswordAuthentication no` en un servidor en la nube **sin haber probado antes el acceso por llave SSH**, bloqueándote fuera.
- Añadir reglas en `firewall-cmd --permanent` y olvidar `firewall-cmd --reload` creyendo que ya aplicaron en caliente.
- Poner permisos demasiado abiertos en `~/.ssh/authorized_keys` (debe ser `600` y `~/.ssh` `700`, si no `sshd` rechaza la clave por seguridad).

## Checklist antes de avanzar

- [ ] Verificar permisos `700` en `~/.ssh` y `600` en `authorized_keys`.
- [ ] Probar `sudo sshd -t` antes de recargar SSH.
- [ ] Manejar runtime vs `--permanent` + `--reload` en `firewalld` y consultar contextos `ls -Z`.
