---
title: "FortiGate 10 · VPN IPsec Sitio a Sitio y Acceso Remoto (IKEv1 / IKEv2)"
order: 19
category: "Fortinet FortiGate"
description: "Arquitectura de túneles VPN IPsec Route-Based en FortiGate: Fase 1 (IKE), Fase 2 (ESP/PFS), Dead Peer Detection, interoperabilidad con Cisco IOS y diagnóstico."
readTimeMinutes: 50
---

# Manual Técnico: VPN IPsec Sitio a Sitio y Acceso Remoto en FortiGate

Las redes privadas virtuales **IPsec (Internet Protocol Security)** constituyen el estándar industrial para interconectar sucursales, centros de datos, nubes públicas (AWS, Azure, GCP) y equipos de campo sobre redes públicas no confiables. En **FortiGate**, los procesadores especializados de red y contenido (**NP6 / NP7** y **CP8 / CP9**) descargan por hardware tanto la encapsulación **ESP** como el cifrado simétrico AES-GCM/AES-CBC, permitiendo alcanzar decenas de gigabits por segundo de tráfico cifrado con latencia mínima.

Sin embargo, gran parte de los incidentes críticos de conectividad en producción se originan en conceptos mal comprendidos de **IKEv1 frente a IKEv2**, discrepancias de **Traffic Selectors (Proxy IDs)** al interoperar con otros fabricantes (Cisco IOS/ASA, Palo Alto, Check Point), errores en **NAT-Traversal (UDP 4500)**, ausencia de rutas **Blackhole** o errores silenciosos en las políticas bidireccionales de firewall. Este manual disecciona la arquitectura **Route-Based (VTI)** de FortiOS 7.x, el flujo exacto de negociación IKE y la metodología sistemática de depuración con el demonio **`ike`**.

---

## 1. Arquitectura Route-Based (VTI) frente a Policy-Based en FortiOS

![Negociación IPsec Site-to-Site IKE Fase 1/Fase 2 ESP y arquitectura Route-Based VTI](/illustrations/manuals/fortigate-10-vpn-ipsec.svg)

FortiOS soporta dos modelos para construir túneles IPsec, aunque **Route-Based VPN** es el estándar arquitectónico recomendado en el 99 % de los despliegues modernos:

### Modelo Route-Based (Interfaz Virtual VTI)
Al crear una configuración `phase1-interface` y `phase2-interface`, FortiOS genera automáticamente una **interfaz de túnel virtual L3** (por ejemplo, `VPN_TO_CISCO_HQ`). Desde ese instante, el firewall trata el túnel igual que una interfaz física adicional:
- **Enrutamiento Dinámico y SD-WAN:** Permite ejecutar **OSPF**, **BGP**, **RIP**, rutas estáticas con métricas administrativas (`distance`) y miembros **SD-WAN** con medición SLA (`health-check`) sobre dos túneles ISP simultáneos para balanceo o *failover* sub-segundo.
- **Selectores Universales (`0.0.0.0/0`):** Cuando ambos extremos soportan Route-Based VTI (por ejemplo, FortiGate ↔ FortiGate o FortiGate ↔ Cisco IOS `Tunnel ipsec ipv4`), los selectores de Fase 2 pueden configurarse como `0.0.0.0/0 <-> 0.0.0.0/0`, dejando que sea la tabla de enrutamiento (RIB/FIB) y las políticas de firewall quienes controlen qué subredes cruzan el túnel, sin multiplicar SAs por cada nueva VLAN.
- **Políticas Limpias y Explícitas:** Requiere políticas estándar `srcintf="port2" dstintf="VPN_TO_CISCO_HQ"` y la inversa `srcintf="VPN_TO_CISCO_HQ" dstintf="port2"`, permitiendo aplicar Antivirus, IPS y logging granular sobre tráfico cifrado.

### Modelo Policy-Based (Heredado)
En el modelo antiguo, no existe interfaz virtual; una única política especial con `action ipsec` encapsula paquetes coincidentes hacia la interfaz WAN. **Limitaciones críticas:** no soporta enrutamiento dinámico OSPF/BGP, no puede integrarse en SD-WAN y complica severamente la lectura de tablas de rutas y NAT. Solo debe conservarse si se migran equipos heredados antiguos que no permiten modo interfaz.

---

## 2. Mecánica Interna: IKEv1 vs IKEv2, Fase 1, Fase 2, NAT-T y DPD

El establecimiento de una VPN IPsec ocurre en dos fases criptográficas secuenciales negociadas por el demonio **`ike`** sobre el plano de control antes de que el kernel/NPU cifre paquetes de datos:

### Fase 1: Establecimiento del Canal de Control Seguro (`IKE SA`)
Su único objetivo es **autenticar a los dos gateways** y crear un túnel cifrado de control para negociar claves de forma confidencial.
- **Puertos:** Utiliza **UDP/500** por defecto. Si cualquiera de los extremos detecta un dispositivo NAT intermedio mediante el intercambio de hashes `NAT-D` (*NAT Detection*), ambos extremos conmutan automáticamente a **NAT-Traversal (NAT-T) encapsulando IKE y ESP dentro de UDP/4500**.
- **IKEv1 (6 mensajes en Main Mode / 3 en Aggressive Mode):** Más lento y propenso a desincronizaciones en múltiples subredes. *Aggressive Mode* expone hashes de autenticación y debe evitarse salvo escenarios heredados específicos.
- **IKEv2 (4 mensajes: `IKE_SA_INIT` + `IKE_AUTH`):** Estándar moderno recomendado. Resiste mejor ataques DoS mediante cookies IKEv2, negocia rangos de subredes asimétricos en un solo `Child SA`, soporta autenticación **EAP** para acceso remoto Dial-Up y recupera sesiones caídas con mayor rapidez.

### Fase 2: Negociación del Túnel de Datos (`IPsec SA` / `Child SA`)
Una vez protegida la Fase 1, ambos pares negocian los parámetros del túnel que cifrará el tráfico real de usuarios:
- **Protocolo de Transporte:** **ESP (Protocolo IP 50)** cuando existe conectividad IP pública directa sin NAT, o **ESP encapsulado en UDP/4500** cuando hay NAT intermedio. *(AH — Protocolo IP 51 — no cifra datos y es incompatible con NAT).*
- **PFS (*Perfect Forward Secrecy*):** Si está habilitado (`set pfs enable`), exige ejecutar un nuevo intercambio **Diffie-Hellman** independiente en Fase 2. Garantiza que, incluso si un atacante comprometiera en el futuro la clave maestra de Fase 1, no podrá descifrar las claves de sesión pasadas de Fase 2.
- **Traffic Selectors / Proxy IDs:** Definen exactamente qué subred origen y qué subred destino pueden viajar dentro de esa SA Fase 2. **Ambos extremos deben coincidir simétricamente** (a menos que ambos operen con `0.0.0.0/0` sobre interfaces VTI).

### Comparativa Técnica: Recomendaciones Criptográficas y Operativas (FortiOS 7.x)

| Parámetro IPsec | Configuración Recomendada | Valores Obsoletos a Prohibir | Justificación Técnica |
| :--- | :--- | :--- | :--- |
| **Versión IKE** | `ike-version 2` | `ike-version 1` (Aggressive Mode) | Menor latencia de negociación (4 mensajes), soporte nativo de múltiples subredes y mayor seguridad anti-spoofing |
| **Cifrado y Hash (Fase 1 & 2)** | `aes256-sha256` o `aes256gcm-prfsha256` | `des`, `3des`, `md5`, `sha1` | AES-GCM ofrece cifrado autenticado (AEAD) con menor sobrecarga de CPU/NPU; DES/3DES/MD5/SHA1 son vulnerables |
| **Grupo Diffie-Hellman (`dhgrp`)** | `14` (2048-bit MODP), `19` o `20` (ECDH P-256/P-384) | `1`, `2`, `5` | Los grupos 1, 2 y 5 (<1536 bits) pueden factorizarse con recursos modernos; ECDH 19/20 aporta máxima seguridad y velocidad |
| **Lifetime Fase 1 / Fase 2** | Fase 1: `86400 s` (24 h) / Fase 2: `3600–28800 s` | Valores < `300 s` en enlaces inestables | Rotación frecuente de claves sin causar renegociaciones continuas innecesarias |
| **Dead Peer Detection (`dpd`)** | `on-idle` (`retryinterval 10`, `retrycount 3`) | `disable` | Si el peer cae sin enviar `DELETE`, DPD detecta la muerte en ~30 segundos, derriba el túnel y **retira la ruta estática/BGP** permitiendo failover |
| **Ruta Blackhole** | Estática con `distance 254` hacia subred remota | Omitir Blackhole | Evita que, al caer el túnel VPN, el tráfico privado `10.10.0.0/24` escape hacia la ruta por defecto (`0.0.0.0/0`) por Internet |

---

## 3. Configuración Completa en FortiOS CLI (Route-Based + Cisco IOS Interoperable)

A continuación se presenta la configuración completa de ambos extremos para interconectar un **FortiGate** (`192.0.2.2`, LAN `10.20.0.0/24`) contra un **Router Cisco IOS-XE** (`198.51.100.2`, LAN `10.10.0.0/24`) usando **IKEv2 Route-Based VTI**.

### Lado FortiGate (`FGT-SUCURSAL`)

```fortigate
# 1. Fase 1: Interfaz virtual VTI, IKEv2, AES256-SHA256, DH14, PSK y DPD on-idle
config vpn ipsec phase1-interface
    edit "VPN_TO_CISCO_HQ"
        set interface "port1"
        set ike-version 2
        set peertype any
        set net-device disable
        set proposal aes256-sha256
        set dpd on-idle
        set dhgrp 14
        set nattraversal enable
        set remote-gw 198.51.100.2
        set psksecret "ClaveSuperRobusta_IPsec_2026!"
        set dpd-retrycount 3
        set dpd-retryinterval 10
        set keylife 86400
    next
end

# 2. Fase 2: ESP AES256-SHA256, PFS obligatorio y Traffic Selectors 0.0.0.0/0 para VTI
# Nota: si el Cisco usa Crypto Map clasico en vez de VTI, especificar src-subnet y dst-subnet exactos
config vpn ipsec phase2-interface
    edit "VPN_TO_CISCO_HQ_P2"
        set phase1name "VPN_TO_CISCO_HQ"
        set proposal aes256-sha256
        set pfs enable
        set dhgrp 14
        set auto-negotiate enable
        set keylifeseconds 3600
        set src-subnet 0.0.0.0 0.0.0.0
        set dst-subnet 0.0.0.0 0.0.0.0
    next
end

# 3. Opcional: Asignar IP /30 a la interfaz virtual si se ejecutara BGP/OSPF sobre el tunel
config system interface
    edit "VPN_TO_CISCO_HQ"
        set ip 169.254.10.2 255.255.255.255
        set remote-ip 169.254.10.1 255.255.255.252
        set allowaccess ping
        set mtu-override enable
        set mtu 1420
    next
end

# 4. Enrutamiento estatico hacia sede central + Ruta Blackhole de seguridad (distance 254)
config router static
    edit 10
        set dst 10.10.0.0 255.255.255.0
        set device "VPN_TO_CISCO_HQ"
        set distance 10
    next
    edit 11
        set dst 10.10.0.0 255.255.255.0
        set blackhole enable
        set distance 254
    next
end

# 5. Objetos de red y Politicas bidireccionales OBLIGATORIAS sin NAT (nat disable)
config firewall address
    edit "LAN_SUCURSAL_10.20"
        set subnet 10.20.0.0 255.255.255.0
    next
    edit "LAN_HQ_10.10"
        set subnet 10.10.0.0 255.255.255.0
    next
end

config firewall policy
    edit 30
        set name "LAN_TO_VPN_HQ"
        set srcintf "port2"
        set dstintf "VPN_TO_CISCO_HQ"
        set action accept
        set srcaddr "LAN_SUCURSAL_10.20"
        set dstaddr "LAN_HQ_10.10"
        set schedule "always"
        set service "ALL"
        set logtraffic all
        set nat disable
    next
    edit 31
        set name "VPN_HQ_TO_LAN"
        set srcintf "VPN_TO_CISCO_HQ"
        set dstintf "port2"
        set action accept
        set srcaddr "LAN_HQ_10.10"
        set dstaddr "LAN_SUCURSAL_10.20"
        set schedule "always"
        set service "ALL"
        set logtraffic all
        set nat disable
    next
end
```

### Lado Contraparte Cisco IOS-XE (VTI IKEv2 Equivalente)

```cisco
crypto ikev2 proposal PROP_FORTI
 encryption aes-cbc-256
 integrity sha256
 group 14
!
crypto ikev2 policy POL_FORTI
 proposal PROP_FORTI
!
crypto ikev2 keyring KEY_FORTI
 peer FGT_SUCURSAL
  address 192.0.2.2
  pre-shared-key ClaveSuperRobusta_IPsec_2026!
!
crypto ikev2 profile PROF_FORTI
 match identity remote address 192.0.2.2 255.255.255.255
 authentication remote pre-share
 authentication local pre-share
 keyring local KEY_FORTI
 dpd 10 3 on-demand
!
crypto ipsec transform-set TS_FORTI esp-aes 256 esp-sha256-hmac
 mode tunnel
!
crypto ipsec profile IPSEC_PROF_FORTI
 set transform-set TS_FORTI
 set pfs group14
 set ikev2-profile PROF_FORTI
!
interface Tunnel10
 ip address 169.254.10.1 255.255.255.252
 ip mtu 1420
 ip tcp adjust-mss 1380
 tunnel source GigabitEthernet0/0
 tunnel mode ipsec ipv4
 tunnel destination 192.0.2.2
 tunnel protection ipsec profile IPSEC_PROF_FORTI
!
ip route 10.20.0.0 255.255.255.0 Tunnel10
```

> **Nota crítica sobre `set net-device disable` y `MTU 1420`:**
> - Con `net-device disable` en Fase 1 (por defecto en túneles estáticos), FortiGate agrupa eficazmente el tráfico en el túnel sin crear subinterfaces dinámicas por peer; para túneles **Dial-Up** (donde múltiples sucursales dinámicas o usuarios remotos FortiClient se conectan con IKEv2/EAP) con enrutamiento dinámico o SD-WAN, se usa `set net-device enable`.
> - El ajuste de **MTU (`1420`)** y **TCP MSS (`1380`)** en túneles evita la fragmentación de paquetes grandes tras añadir las cabeceras IP + ESP + UDP 4500 (~56–76 bytes de overhead), previniendo conexiones HTTPS/SMB colgadas silenciosamente (*Black Hole PMTUD*).

---

## 4. Escenario Práctico Resuelto: Migración de Crypto Map Múltiple a VTI y Problemas de MTU

Una empresa operaba un enlace IPsec entre un FortiGate sucursal y un router central con **12 subredes locales** contra **8 subredes centrales**. Originalmente se configuraron 96 pares individuales de Fase 2 (combinaciones cruzadas), lo que causaba renegociaciones constantes y caídas intermitentes cuando una subred adicional era añadida en la sede central.

### Resolución de Ingeniería Paso a Paso
1. **Unificación a Traffic Selectors `0.0.0.0/0` sobre VTI:** Se reconfiguró la Fase 2 del FortiGate con una única entrada `src-subnet 0.0.0.0/0` y `dst-subnet 0.0.0.0/0` emparejada con la interfaz `Tunnel10` (`mode ipsec ipv4`) en Cisco. El número de IPsec SAs bajó de 96 a **1 sola SA bidireccional** acelerada limpiamente en el chip **NP6/NP7**.
2. **Enrutamiento Dinámico BGP sobre el Túnel:** Se asignaron direcciones `/30` (`169.254.10.1` y `169.254.10.2`) y se levantó vecindad eBGP para anunciar automáticamente cualquier nueva VLAN sin volver a tocar la configuración IPsec.
3. **Resolución de colgados en cargas SMB/HTTPS grandes:** Al transferir archivos pesados por SMB sobre la VPN, las sesiones quedaban atascadas en `SYN-ACK`. Un `sniffer` mostró paquetes de `1500 bytes` con flag `DF` (*Don't Fragment*) descartados tras la encapsulación ESP. Se aplicó `set tcp-mss-sender 1360` y `set tcp-mss-receiver 1360` dentro de las políticas `30` y `31` en FortiGate (junto con `ip tcp adjust-mss 1380` en Cisco), resolviendo las transferencias al instante.

---

## 5. Comandos de Verificación y Salidas Reales de Diagnóstico (`ike`)

```fortigate
# 1. Verificar resumen rapido de tuneles (estado UP/DOWN y contadores de trafico cifrado)
FGT-SUCURSAL # get vpn ipsec tunnel summary
'VPN_TO_CISCO_HQ' 198.51.100.2:0  selectors(total,up): 1/1  rx(pkt,err): 142810/0  tx(pkt,err): 158922/0

# 2. Inspeccionar detalles de Fase 1 y Fase 2 (SPI, algoritmos negociados, out_bytes/in_bytes, NPU offload)
FGT-SUCURSAL # diagnose vpn tunnel list name "VPN_TO_CISCO_HQ"
list ipsec tunnel by names in vd 0
------------------------------------------------------
name=VPN_TO_CISCO_HQ ver=2 serial=1 192.0.2.2:0->198.51.100.2:0 tun_id=198.51.100.2
bound_if=3 lgwy=static/1 tun=intf mode=auto/1 encap=none/552 options[0228]=npu rgwy-chg
proxyid_num=1 child_num=0 refcnt=6 ilast=1 olast=1 ad=/0
stat: rxp=142810 txp=158922 rxb=189402112 txb=204119840
dpd: mode=on-idle on=1 idle=10000ms retry=3 count=0 seqno=412
natt: mode=none draft=0 interval=0 remote_port=0
proxyid=VPN_TO_CISCO_HQ_P2 proto=0 sa=1 ref=2 serial=1 auto-negotiate
  src: 0:0.0.0.0-255.255.255.255:0
  dst: 0:0.0.0.0-255.255.255.255:0
  SA:  ref=6 options=10226 type=00 soft=0 mtu=1420 expire=2941/0B replaywin=2048
       seqno=00026d2a esn=0 replaywin_lastseq=00022d91 qat=0 rekey=0
  life: type=01 bytes=0/0 timeout=3570/3600
  dec: spi=9a81f2c4 esp=aes key=32 ... ah=sha256 key=32 ...
  enc: spi=4c11b902 esp=aes key=32 ... ah=sha256 key=32 ...
  dec:pkts/bytes=142810/189402112, enc:pkts/bytes=158922/204119840
  npu_flag=03 npu_rgwy=198.51.100.2 npu_lgwy=192.0.2.2 npu_selid=1

# 3. Verificar que los paquetes cifrados UDP 500/4500 o ESP fluyen por port1
FGT-SUCURSAL # diagnose sniffer packet port1 "host 198.51.100.2 and (port 500 or port 4500 or esp)" 4

# 4. Reiniciar negociacion IKE limpia y capturar debug detallado en vivo
FGT-SUCURSAL # diagnose vpn ike gateway flush name "VPN_TO_CISCO_HQ"
FGT-SUCURSAL # diagnose debug reset
FGT-SUCURSAL # diagnose debug console timestamp enable
FGT-SUCURSAL # diagnose debug application ike -1
FGT-SUCURSAL # diagnose debug enable
```

> **Interpretación clave de `diagnose vpn tunnel list`:**
> - `npu_flag=03` confirma que tanto el cifrado (`enc`) como el descifrado (`dec`) están **100 % descargados por hardware** al procesador NP6/NP7.
> - Si `enc:pkts` crece al hacer ping pero `dec:pkts` permanece en `0`, el tráfico sale cifrado pero el extremo remoto no responde (falta ruta de retorno, política inversa o NAT accidental en uno de los dos firewalls).

---

## Errores comunes y troubleshooting en producción

| Síntoma Observado (`ike -1` o `tunnel list`) | Causa Raíz Exacta | Solución Verificada |
| :--- | :--- | :--- |
| `no response from peer` / retransmisiones en puerto UDP 500 | Firewall del ISP o router frontera bloquea UDP 500/4500, IP `remote-gw` incorrecta o `local-gw` equivocada en WAN multi-IP | Validar alcance con `diagnose sniffer packet port1` y comprobar que no existe doble NAT bloqueando UDP 500/4500 |
| `INVALID_ID_INFORMATION` o `AUTHENTICATION_FAILED` en IKEv2 | Contraseña `psksecret` diferente entre peers, o ID de identidad (`localid`/`peerid`) esperado no coincide tras un NAT | Reingresar PSK idéntica; si hay NAT delante del peer, configurar `set peertype any` o especificar el `peerid` real |
| Fase 1 `UP`, Fase 2 cae con `NO_PROPOSAL_CHOSEN` | Discrepancia en cifrado/hash (`aes256-sha256` vs `aes128-sha1`), estado de **PFS** (`enable` vs `disable`) o grupo DH (`dhgrp 14` vs `5`) | Igualar milimétricamente `proposal`, `pfs` y `dhgrp` en Fase 2 en ambos extremos |
| Fase 1 `UP`, Fase 2 cae con `TS_UNACCEPTABLE` (IKEv2) o `INVALID_PROXY_ID` (IKEv1) | Los selectores `src-subnet` / `dst-subnet` de FortiGate no coinciden exactamente con la ACL o subredes configuradas en el extremo remoto | Emparejar exactamente las subredes locales/remotas (o usar `0.0.0.0/0` mutuo si ambos lados son VTI) |
| Túnel `UP`, `enc:pkts > 0` pero `dec:pkts == 0` | Falta política inversa `VPN -> LAN`, falta ruta estática de retorno o alguien dejó **`nat enable`** en la política VPN | Confirmar `set nat disable` en ambas políticas VPN y verificar `get router info routing-table all` |
| Tráfico ping funciona pero HTTP/SMB grande se cuelga | Fragmentación excede MTU WAN tras encapsular ESP y paquetes con bit `DF` se pierden en Internet | Configurar `set tcp-mss-sender 1360` y `set tcp-mss-receiver 1360` en la política de firewall o `mtu 1420` en la interfaz VTI |

---

## Checklist de dominio y verificación rápida

- [ ] Construir siempre nuevos túneles con arquitectura **Route-Based (`phase1-interface`)** para habilitar enrutamiento, SD-WAN y políticas limpias.
- [ ] Exigir **IKEv2** con `aes256-sha256` (o `aes256gcm-prfsha256`), **DH Grupo 14/19/20** y **PFS habilitado** en Fase 2.
- [ ] Configurar **Dead Peer Detection (`on-idle`)** para limpiar SAs muertas y disparar reconvergencia de rutas/SD-WAN.
- [ ] Añadir obligatoriamente una **ruta Blackhole (`distance 254`)** por cada subred remota para impedir fugas de tráfico privado por Internet si cae el túnel.
- [ ] Crear **políticas bidireccionales explícitas** (`LAN -> VPN` y `VPN -> LAN`) asegurando **`nat disable`** salvo NAT específico requerido por solapamiento de IPs.
- [ ] Ajustar **TCP MSS (`1360–1380`)** para evitar fallos silenciosos de PMTUD en aplicaciones TCP pesadas sobre ESP + NAT-T.
- [ ] Confirmar `npu_flag=03` y contadores simétricos `enc:pkts` / `dec:pkts` en `diagnose vpn tunnel list` antes de dar por cerrado el cambio.
