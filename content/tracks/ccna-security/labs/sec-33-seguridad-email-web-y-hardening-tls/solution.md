# Solución — Seguridad de Email (SPF/DKIM/DMARC), Proxy Web y Hardening TLS

## Configuración completa

### R-EDGE (`vios-l3`)

```cisco
enable
configure terminal
hostname R-EDGE
ip routing
!
interface GigabitEthernet0/0
 description Enlace hacia SEC-GATEWAY
 ip address 10.40.10.1 255.255.255.0
 no shutdown
!
interface GigabitEthernet0/1
 description Enlace hacia LAN CLIENT
 ip address 10.40.20.1 255.255.255.0
 ip access-group WEB-PROXY-FILTER in
 no shutdown
!
ip access-list extended WEB-PROXY-FILTER
 permit udp 10.40.20.0 0.0.0.255 host 10.40.10.10 eq domain
 permit tcp 10.40.20.0 0.0.0.255 host 10.40.10.10 eq domain
 permit tcp 10.40.20.0 0.0.0.255 host 10.40.10.10 eq 3128
 permit tcp 10.40.20.0 0.0.0.255 host 10.40.10.10 eq 443
 permit icmp 10.40.20.0 0.0.0.255 10.40.10.0 0.0.0.255
 deny   tcp 10.40.20.0 0.0.0.255 any eq www log
 deny   ip any any log
!
end
write memory
```

### SEC-GATEWAY (`noble-linux`)

```bash
# 1. Configurar red base en SEC-GATEWAY
sudo ip addr add 10.40.10.10/24 dev ens3 2>/dev/null || true
sudo ip link set ens3 up
sudo ip route replace default via 10.40.10.1

# 2. Crear zona DNS corp.local con registros SPF, DKIM y DMARC
sudo mkdir -p /etc/bind
sudo tee /etc/bind/db.corp.local >/dev/null <<'EOF'
$TTL    3600
@       IN      SOA     ns1.corp.local. admin.corp.local. (
                        2026120901 ; Serial
                        3600       ; Refresh
                        900        ; Retry
                        604800     ; Expire
                        300 )      ; Negative Cache TTL
;
@               IN      NS      ns1.corp.local.
@               IN      MX 10   mail.corp.local.
ns1             IN      A       10.40.10.10
mail            IN      A       10.40.10.10
portal          IN      A       10.40.10.10
@               IN      TXT     "v=spf1 ip4:10.40.10.10 -all"
s2026._domainkey IN     TXT     "v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA0ExampleKeyLabOnly"
_dmarc          IN      TXT     "v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s; pct=100; rua=mailto:dmarc@corp.local"
EOF

# 3. Configurar reglas de filtrado en Proxy Web (Squid)
sudo mkdir -p /etc/squid/conf.d
sudo tee /etc/squid/conf.d/corp-filter.conf >/dev/null <<'EOF'
http_port 3128
acl corp_lan src 10.40.20.0/24
acl blocked_domains dstdomain .malware-test.example .phishing-demo.example .anon-upload.example
http_access deny blocked_domains
http_access allow corp_lan
http_access deny all
EOF

# 4. Generar certificado TLS y endurecer Nginx a TLS 1.2 / 1.3
sudo mkdir -p /etc/nginx/conf.d /etc/ssl/private /etc/ssl/certs
sudo openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
  -keyout /etc/ssl/private/portal.corp.local.key \
  -out /etc/ssl/certs/portal.corp.local.crt \
  -subj "/CN=portal.corp.local"

sudo tee /etc/nginx/conf.d/tls-hardening.conf >/dev/null <<'EOF'
server {
    listen 443 ssl;
    server_name portal.corp.local;

    ssl_certificate     /etc/ssl/certs/portal.corp.local.crt;
    ssl_certificate_key /etc/ssl/private/portal.corp.local.key;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    ssl_ciphers         ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-RSA-AES128-GCM-SHA256;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    location / {
        return 200 "SEC-GATEWAY HTTPS Hardened OK\n";
    }
}
EOF

# Reiniciar servicios si están instalados en el nodo
sudo systemctl restart bind9 2>/dev/null || true
sudo systemctl restart squid 2>/dev/null || true
sudo nginx -t 2>/dev/null && sudo systemctl restart nginx 2>/dev/null || true
```

### CLIENT (`noble-linux`)

```bash
sudo ip addr add 10.40.20.20/24 dev ens3 2>/dev/null || true
sudo ip link set ens3 up
sudo ip route replace default via 10.40.20.1

# Validación de conectividad y handshake TLS 1.2/1.3 frente a TLS 1.0
ping -c 3 10.40.10.10
openssl s_client -connect 10.40.10.10:443 -tls1_2 </dev/null
openssl s_client -connect 10.40.10.10:443 -tls1_3 </dev/null
openssl s_client -connect 10.40.10.10:443 -tls1 </dev/null
```

## Explicación técnica

La arquitectura implementada combina controles en capas L3/L4, DNS y L7. En `R-EDGE`, la ACL `WEB-PROXY-FILTER` impone que toda estación de la subred `10.40.20.0/24` envíe sus consultas DNS (`53`), navegación delegada (`3128`) y acceso al portal (`443`) exclusivamente hacia `SEC-GATEWAY` (`10.40.10.10`), denegando conexiones HTTP directas que intentarían evadir el proxy. En el plano de correo, la zona `/etc/bind/db.corp.local` integra **SPF** (`-all` para evitar emisores no autorizados), **DKIM** (`s2026._domainkey` para integridad criptográfica) y **DMARC** (`p=reject` con alineamiento estricto `adkim=s; aspf=s`). Finalmente, `/etc/squid/conf.d/corp-filter.conf` evalúa `blocked_domains` antes de permitir el tráfico de `corp_lan`, mientras `/etc/nginx/conf.d/tls-hardening.conf` elimina versiones TLS heredadas manteniendo exclusivamente **TLSv1.2** y **TLSv1.3** con cifrados AEAD.

## Verificación esperada

```text
R-EDGE# show access-lists WEB-PROXY-FILTER
Extended IP access list WEB-PROXY-FILTER
    10 permit udp 10.40.20.0 0.0.0.255 host 10.40.10.10 eq domain
    20 permit tcp 10.40.20.0 0.0.0.255 host 10.40.10.10 eq domain
    30 permit tcp 10.40.20.0 0.0.0.255 host 10.40.10.10 eq 3128
    40 permit tcp 10.40.20.0 0.0.0.255 host 10.40.10.10 eq 443
    50 permit icmp 10.40.20.0 0.0.0.255 10.40.10.0 0.0.0.255
    60 deny tcp 10.40.20.0 0.0.0.255 any eq www log
    70 deny ip any any log

$ grep -E "TLSv1\.2|TLSv1\.3|blocked_domains" /etc/nginx/conf.d/tls-hardening.conf /etc/squid/conf.d/corp-filter.conf
/etc/nginx/conf.d/tls-hardening.conf:    ssl_protocols       TLSv1.2 TLSv1.3;
/etc/squid/conf.d/corp-filter.conf:acl blocked_domains dstdomain .malware-test.example .phishing-demo.example .anon-upload.example
/etc/squid/conf.d/corp-filter.conf:http_access deny blocked_domains
```
