# Solución — Respuesta a Incidentes: auditd, Syslog Remoto hacia SIEM y Contención ACL/nftables

## Configuración completa

### R-CORE (`vios-l3`)

```cisco
enable
configure terminal
hostname R-CORE
ip routing
!
interface GigabitEthernet0/0
 description Red Servidores Monitoreados
 ip address 10.80.10.1 255.255.255.0
 ip access-group SOC-CONTAINMENT in
 no shutdown
!
interface GigabitEthernet0/1
 description Red SIEM / SOC
 ip address 10.80.20.1 255.255.255.0
 no shutdown
!
ip access-list extended SOC-CONTAINMENT
 deny   ip host 198.51.100.77 any log
 deny   ip any host 198.51.100.77 log
 permit tcp 10.80.10.0 0.0.0.255 host 10.80.20.50 eq 514
 permit tcp 10.80.10.0 0.0.0.255 host 10.80.20.50 eq 6514
 permit ip 10.80.10.0 0.0.0.255 10.80.20.0 0.0.0.255
 permit ip any any
!
end
write memory
```

### SIEM-COLLECTOR (`noble-linux`)

```bash
# 1. Configurar red en SIEM-COLLECTOR
sudo ip addr add 10.80.20.50/24 dev ens3 2>/dev/null || true
sudo ip link set ens3 up
sudo ip route replace default via 10.80.20.1

# 2. Habilitar recepción rsyslog TCP en puerto 514 y almacenamiento por host
sudo tee /etc/rsyslog.d/10-collector.conf >/dev/null <<'EOF'
module(load="imtcp")
input(type="imtcp" port="514")

$template RemoteHostLogs,"/var/log/remote/%FROMHOST-IP%/%PROGRAMNAME%.log"
*.* ?RemoteHostLogs
EOF

sudo mkdir -p /var/log/remote
sudo chown syslog:adm /var/log/remote 2>/dev/null || true
sudo systemctl enable --now rsyslog
sudo systemctl restart rsyslog
```

### SRV-MON (`noble-linux`)

```bash
# 1. Configurar red en SRV-MON
sudo ip addr add 10.80.10.10/24 dev ens3 2>/dev/null || true
sudo ip link set ens3 up
sudo ip route replace default via 10.80.10.1

# 2. Instalar auditd si no está presente y crear reglas persistentes en /etc/audit/rules.d/
command -v auditctl >/dev/null || (sudo apt-get update && sudo apt-get install -y auditd audispd-plugins)
sudo mkdir -p /etc/audit/rules.d
sudo tee /etc/audit/rules.d/99-identity-watch.rules >/dev/null <<'EOF'
-w /etc/passwd -p wa -k identity_passwd
-w /etc/sudoers -p wa -k priv_sudoers
-w /etc/sudoers.d/ -p wa -k priv_sudoers
EOF

sudo systemctl enable --now auditd
sudo augenrules --load
sudo auditctl -l

# 3. Configurar envío remoto rsyslog hacia SIEM-COLLECTOR (TCP 514)
sudo tee /etc/rsyslog.d/50-siem.conf >/dev/null <<'EOF'
$ActionQueueType LinkedList
$ActionQueueFileName siem_queue
$ActionResumeRetryCount -1
*.* @@10.80.20.50:514
EOF

sudo systemctl restart rsyslog
logger -t SOC_INCIDENT "Telemetria auditd y syslog activa hacia SIEM-COLLECTOR"

# 4. Contención local con nftables bloqueando la IP sospechosa 198.51.100.77
sudo tee /etc/nftables.conf >/dev/null <<'EOF'
#!/usr/sbin/nft -f
flush ruleset

table inet containment {
    chain input {
        type filter hook input priority 0; policy accept;
        ip saddr 198.51.100.77 counter drop
    }
    chain output {
        type filter hook output priority 0; policy accept;
        ip daddr 198.51.100.77 counter drop
    }
}
EOF

sudo nft -f /etc/nftables.conf
sudo systemctl enable nftables 2>/dev/null || true
```

## Explicación técnica

Esta implementación materializa las fases de **Preparation**, **Identification** y **Containment** del ciclo **PICERL**. Las reglas `auditd` con modificadores `-p wa` vigilan cualquier escritura o alteración de permisos sobre `/etc/passwd` y `/etc/sudoers` a nivel de llamadas al sistema del kernel, evitando que manipulaciones de cuentas pasen desapercibidas. Al combinarlas con `rsyslog` en modo TCP (`@@10.80.20.50:514`) y cola persistente en disco, los eventos abandonan `SRV-MON` inmediatamente hacia `SIEM-COLLECTOR`, preservando la evidencia aunque un atacante borre los archivos locales. Finalmente, la contención se aplica en dos planos independientes: la tabla `inet containment` de `nftables` descarta paquetes entrantes y salientes de `198.51.100.77` en el host, mientras la ACL `SOC-CONTAINMENT` en `R-CORE` bloquea y registra cualquier intento adicional en la red.

## Verificación esperada

```text
R-CORE# show access-lists SOC-CONTAINMENT
Extended IP access list SOC-CONTAINMENT
    10 deny ip host 198.51.100.77 any log
    20 deny ip any host 198.51.100.77 log
    30 permit tcp 10.80.10.0 0.0.0.255 host 10.80.20.50 eq 514
    40 permit tcp 10.80.10.0 0.0.0.255 host 10.80.20.50 eq 6514
    50 permit ip 10.80.10.0 0.0.0.255 10.80.20.0 0.0.0.255
    60 permit ip any any

$ sudo auditctl -l
-w /etc/passwd -p wa -k identity_passwd
-w /etc/sudoers -p wa -k priv_sudoers
-w /etc/sudoers.d/ -p wa -k priv_sudoers

$ sudo nft list ruleset
table inet containment {
	chain input {
		type filter hook input priority filter; policy accept;
		ip saddr 198.51.100.77 counter packets 0 bytes 0 drop
	}
	chain output {
		type filter hook output priority filter; policy accept;
		ip daddr 198.51.100.77 counter packets 0 bytes 0 drop
	}
}
```
