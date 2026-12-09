# Seguridad de Email (SPF/DKIM/DMARC), Proxy Web y Hardening TLS

## Objetivos

- Configurar el enrutamiento inter-VLAN/inter-subred y una ACL extendida en `R-EDGE` que fuerce el tráfico de usuarios hacia el gateway de seguridad `SEC-GATEWAY`.
- Publicar una zona DNS corporativa (`corp.local`) con registros `TXT` válidos para **SPF**, **DKIM** y **DMARC** en modo `p=reject`.
- Implementar filtrado web de dominios no autorizados mediante ACLs en proxy **Squid** (`/etc/squid/conf.d/corp-filter.conf`).
- Endurecer el servidor HTTPS **Nginx** permitiendo exclusivamente **TLS 1.2** y **TLS 1.3** y comprobar la negociación criptográfica desde `CLIENT` con `openssl s_client`.

## Topología

La topología separa la red de clientes corporativos del segmento de servicios de seguridad mediante un router de borde Cisco IOS:

- **Equipos**: `SEC-GATEWAY` (`noble-linux`), `R-EDGE` (`vios-l3`) y `CLIENT` (`noble-linux`).
- **Enlaces**:
  - `SEC-GATEWAY` (`ens3`, puerto `0`) ↔ `R-EDGE` (`Gi0/0`, puerto `0`)
  - `CLIENT` (`ens3`, puerto `0`) ↔ `R-EDGE` (`Gi0/1`, puerto `1`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SEC-GATEWAY` | `ens3` | `10.40.10.10/24` | `10.40.10.1` |
| `R-EDGE` | `Gi0/0` | `10.40.10.1/24` | `—` |
| `R-EDGE` | `Gi0/1` | `10.40.20.1/24` | `—` |
| `CLIENT` | `ens3` | `10.40.20.20/24` | `10.40.20.1` |

## Tareas

1. **Enrutamiento y control de acceso en `R-EDGE`:** Configura las interfaces `Gi0/0` y `Gi0/1` según la tabla de direccionamiento y crea la ACL extendida `WEB-PROXY-FILTER` aplicada en sentido `in` sobre `Gi0/1` para permitir únicamente tráfico desde `10.40.20.0/24` hacia `10.40.10.10` por los puertos `53` (DNS), `3128` (Proxy), `443` (HTTPS) e ICMP, bloqueando la salida directa por HTTP (`80`).
2. **Zona DNS SPF, DKIM y DMARC en `SEC-GATEWAY`:** Configura las interfaces de red en `SEC-GATEWAY` y `CLIENT`, y crea el archivo de zona `/etc/bind/db.corp.local` para el dominio `corp.local` definiendo registros `A`, `MX`, un registro `TXT` `v=spf1` autorizando `10.40.10.10` con `-all`, un registro DKIM `s2026._domainkey` y la política `_dmarc` con `v=DMARC1; p=reject;` y buzón de reportes `rua`.
3. **Filtrado proxy web en `SEC-GATEWAY`:** Configura `/etc/squid/conf.d/corp-filter.conf` definiendo una ACL de red local para `10.40.20.0/24`, una lista de dominios denegados (`acl blocked_domains dstdomain ...`) y la directiva `http_access deny blocked_domains` antes de autorizar el acceso por el puerto `3128`.
4. **Hardening TLS 1.2/1.3 y validación desde `CLIENT`:** Genera un certificado autofirmado RSA 2048/ECDSA en `SEC-GATEWAY`, crea `/etc/nginx/conf.d/tls-hardening.conf` habilitando exclusivamente `ssl_protocols TLSv1.2 TLSv1.3;` con cifrados AEAD fuertes y HSTS, y valida desde `CLIENT` que `TLSv1.2`/`TLSv1.3` completan el handshake mientras protocolos heredados (`-tls1`) son rechazados.

## Verificación

Ejecuta los siguientes comandos en los tres nodos para validar la configuración y la operación de extremo a extremo:

- En `R-EDGE`: `show ip interface brief` y `show ip route connected` para confirmar las subredes `10.40.10.0/24` y `10.40.20.0/24` activas.
- En `R-EDGE`: `show access-lists WEB-PROXY-FILTER` para verificar las entradas de permiso hacia `10.40.10.10` (`3128`, `443`, `53`) y el bloqueo de bypass HTTP.
- En `SEC-GATEWAY`: `cat /etc/bind/db.corp.local` (y `named-checkzone corp.local /etc/bind/db.corp.local` si BIND9 está activo) para auditar `v=spf1`, `_domainkey` y `_dmarc`.
- En `SEC-GATEWAY`: `grep -E "TLSv1\.2|TLSv1\.3|blocked_domains" /etc/nginx/conf.d/tls-hardening.conf /etc/squid/conf.d/corp-filter.conf`.
- En `CLIENT`: `openssl s_client -connect 10.40.10.10:443 -tls1_2 </dev/null` y `openssl s_client -connect 10.40.10.10:443 -tls1 </dev/null` (confirmando rechazo de TLS 1.0).

## Preguntas de repaso

1. **¿Por qué se aplica la ACL `WEB-PROXY-FILTER` en la interfaz `Gi0/1` de `R-EDGE` bloqueando el puerto `80` directo y exigiendo el puerto `3128` hacia `SEC-GATEWAY`?**
   Para evitar que los clientes de la LAN evadan el proxy configurado manualmente saliendo directo a Internet sin pasar por las listas de filtrado URL ni los registros del SWG.
2. **¿Qué diferencia operativa existe entre finalizar un registro SPF con `~all` frente a `-all`?**
   `~all` (*SoftFail*) marca el correo sospechoso para evaluación adicional o carpeta spam, mientras que `-all` (*HardFail*) instruye al receptor (especialmente junto con DMARC `p=reject`) a rechazar mensajes desde IPs no listadas.
3. **¿Por qué debe eliminarse `TLSv1` y `TLSv1.1` en `/etc/nginx/conf.d/tls-hardening.conf` aunque los clientes modernos negocien TLS 1.3 por defecto?**
   Para prevenir ataques de degradación (*downgrade attacks*) y cumplir con estándares como PCI-DSS y NIST, que prohíben protocolos vulnerables a POODLE, BEAST y cifrados CBC obsoletos.
4. **En Squid, ¿por qué el orden de las directivas `http_access deny blocked_domains` y `http_access allow corp_lan` es crítico?**
   Porque Squid evalúa `http_access` de arriba hacia abajo (*first match*); si `allow corp_lan` aparece antes, nunca se evaluará el bloqueo de `blocked_domains`.
