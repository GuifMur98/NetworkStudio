---
title: "Inspección Profunda NGFW: SSL Inspection, IPS, Web Filter y App Control"
order: 4
duration: 45
objectives:
  - "Diferenciar modos de inspección en políticas FortiGate: Flow-based frente a Proxy-based."
  - "Explicar el rol de Certificate Inspection vs Deep SSL Inspection sobre tráfico HTTPS."
  - "Configurar sensores IPS, Web Filtering y Application Control en políticas salientes."
examTopics: ["FG-3.1", "FG-3.2"]
lab: "fg-11-utm-ssl-ips-appcontrol"
quiz:
  - q: "¿Qué ocurre al aplicar Antivirus o IPS sobre HTTPS usando únicamente 'certificate-inspection' en lugar de 'deep-inspection'?"
    options:
      - "FortiGate solo inspecciona SNI/certificado TLS y no puede ver dentro del cuerpo HTTP cifrado"
      - "Descifra automáticamente todo el payload sin CA"
      - "Bloquea todo el puerto 443"
      - "Convierte HTTPS en HTTP plano"
    answer: 0
    explain: "Certificate inspection lee el dominio TLS, pero analizar contenido HTTPS para AV/IPS exige Deep SSL Inspection instalando la CA del firewall en clientes."
  - q: "¿Cuál es la diferencia operativa entre modo 'flow' frente a 'proxy' en FortiGate?"
    options:
      - "Flow inspecciona al vuelo con menor latencia; Proxy reconstruye el stream completo para inspección profunda y funciones avanzadas"
      - "Proxy desactiva el filtrado"
      - "Flow solo opera en VPN"
      - "No existen diferencias"
    answer: 0
    explain: "Flow-based optimiza rendimiento; Proxy-based ofrece buffering completo para análisis exhaustivo."
  - q: "¿Qué perfil identifica aplicaciones L7 como clientes P2P o SSH aunque utilicen el puerto 443?"
    options:
      - "Application Control"
      - "Static Routing"
      - "DHCP Snooping"
      - "DNS Forwarder"
    answer: 0
    explain: "Application Control inspecciona firmas de protocolo L7 independientemente del puerto TCP/UDP."
  - q: "¿Cuál es la diferencia fundamental entre Antivirus e IPS en FortiOS?"
    options:
      - "Antivirus analiza archivos descargados contra malware; IPS detecta exploits y anomalías de paquetes de red"
      - "IPS solo bloquea puertos físicos"
      - "Antivirus configura OSPF"
      - "Ambos operan solo sobre UDP"
    answer: 0
    explain: "IPS frena ataques de red y vulnerabilidades CVE en tráfico incluso sin transferencia de ficheros ejecutables."
---
## Para qué sirve este tema

Un firewall tradicional de capa 3 y 4 permite casi todo el tráfico web saliente porque opera por el puerto TCP `443`, el mismo puerto que utilizan descargas de malware, túneles encubiertos y canales de Comando y Control (C2). Los perfiles de inspección **NGFW / UTM** de FortiOS 7.x dotan al FortiGate de visibilidad profunda de capa 7 directamente dentro de cada política de firewall, permitiéndote bloquear exploits CVE, controlar categorías web, identificar aplicaciones independientemente del puerto y descifrar tráfico TLS cuando la arquitectura de seguridad lo exige.

## 1. Modos de Inspección: Flow-Based vs Proxy-Based

Al crear una `Firewall Policy` en FortiOS puedes seleccionar `set inspection-mode flow` (por defecto en FortiOS 7.x) o `set inspection-mode proxy`. Esta decisión arquitectónica define el equilibrio entre rendimiento y profundidad de análisis:

- **Flow-Based Inspection:** FortiGate analiza los paquetes a medida que atraviesan el firewall sin almacenar el archivo o flujo completo en buffer. Permite aceleración por hardware (SPU/NP/CP) y ofrece la menor latencia posible. Si detecta una amenaza al final de un stream, envía un TCP RST para cortar la conexión antes de que el cliente procese el último segmento.
- **Proxy-Based Inspection:** El firewall termina la conexión TCP del cliente y abre una segunda conexión hacia el servidor destino, reconstruyendo el stream completo en memoria. Habilita funciones exclusivas como **Video Filtering**, reemplazo detallado de mensajes HTTP, **DLP (Data Loss Prevention)** avanzado, **WAF (Web Application Firewall)** e inspección estricta de cabeceras HTTP, a costa de mayor consumo de RAM y CPU.

| Perfil UTM / NGFW | Función principal de seguridad | Requisito SSL para tráfico HTTPS | Modo compatible |
| :--- | :--- | :--- | :--- |
| **Application Control** | Identifica firmas L7 (SSH en 443, Tor, P2P, SaaS) | Certificate Inspection (SNI) o Deep SSL | Flow / Proxy |
| **Web Filter** | Filtra URLs y categorías FortiGuard (Phishing, Malware) | Certificate Inspection (básico) / Deep (URL path completo) | Flow / Proxy |
| **IPS Sensor** | Detecta exploits de red, shellcodes y anomalías CVE | Deep SSL obligatorio si el exploit viaja cifrado | Flow (recomendado) / Proxy |
| **Antivirus** | Analiza ficheros descargados (HTTP, SMTP, FTP, SMB) | Deep SSL obligatorio para ficheros sobre HTTPS | Flow / Proxy |
| **File Filter / DLP** | Bloquea extensiones (`.exe`, `.ps1`) o fugas de patrones | Deep SSL para transferencias HTTPS | Flow (básico) / Proxy |

## 2. Certificate Inspection vs Deep SSL Inspection

Dado que más del 90 % del tráfico corporativo viaja cifrado bajo TLS 1.2/1.3, adjuntar un perfil de Antivirus o IPS sin configurar correctamente `ssl-ssh-profile` resulta ineficaz sobre HTTPS:

1. **Certificate Inspection:** FortiGate inspecciona únicamente el handshake TLS inicial, leyendo el **SNI (Server Name Indication)** del `ClientHello` y el `CN/SAN` del certificado devuelto por el servidor. Permite que **Web Filter** y **Application Control** identifiquen el dominio visitado sin instalar certificados en los equipos clientes, pero **no puede ver el contenido HTTP interno** (por lo que Antivirus e IPS no analizan payloads cifrados).
2. **Deep SSL Inspection (MITM controlado):** FortiGate intercepta la sesión TLS: establece una conexión cifrada con el servidor real y genera dinámicamente un certificado re-firmado con su propia CA (`Fortinet_CA_SSL`) hacia el endpoint cliente. Esto permite analizar URLs completas (`/admin/upload.php`), archivos descargados y ataques dentro de HTTPS. Exige desplegar la CA del FortiGate en el almacén de confianza de los clientes vía GPO o MDM para evitar alertas de navegador y definir excepciones explícitas para categorías sensibles (**Finance/Banking**, **Health**) y aplicaciones con **Certificate Pinning**.

## 3. Configuración CLI de Política con Perfiles UTM y Excepciones SSL

En el siguiente ejemplo se configura una política saliente en modo Flow con **Deep Inspection** (exceptuando banca), un perfil **IPS** orientado a proteger servidores o clientes, **Application Control** y **Web Filter**, además de registrar el tráfico para visibilidad en FortiAnalyzer o memoria local.

```text
config ips sensor
    edit "CORP_CLIENT_IPS"
        config entries
            edit 1
                set severity high critical
                set action block
                set status enable
            next
        end
    next
end

config firewall policy
    edit 20
        set name "LAN_TO_WAN_NGFW"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        set srcaddr "all"
        set dstaddr "all"
        set schedule "always"
        set service "ALL"
        set inspection-mode flow
        set utm-status enable
        set ssl-ssh-profile "deep-inspection"
        set ips-sensor "CORP_CLIENT_IPS"
        set application-list "default"
        set webfilter-profile "default"
        set av-profile "default"
        set nat enable
        set logtraffic all
    next
end
```

Para verificar el estado del motor IPS y las descargas de firmas FortiGuard desde CLI se emplea `diagnose autoupdate versions` y `diagnose ips session list`. Si sospechas falsos positivos de Web Filter o consumo elevado del proxy WAD/IPS, utiliza `diagnose test application ipsmonitor 1` o `diagnose test application wad 1000`.

## Errores comunes

- Habilitar `utm-status enable` junto con un perfil `av-profile` o `ips-sensor` dejando `ssl-ssh-profile "no-inspection"`, dejando ciego al firewall frente a descargas maliciosas sobre HTTPS.
- Activar `deep-inspection` en producción sin haber distribuido previamente la CA del firewall a los equipos Windows/macOS/Linux, provocando fallos masivos en navegadores y utilidades CLI (`curl`, `apt`, `git`).
- No eximir categorías legales/financieras ni servicios con **Certificate Pinning** (actualizaciones de sistema operativo o apps corporativas firmadas) en la lista de exención SSL.
- Aplicar perfiles IPS pensados para servidores dentro de políticas `LAN -> WAN` de usuarios finales, sobrecargando innecesariamente la CPU con miles de firmas irrelevantes para el cliente.

## Checklist antes de avanzar

- [ ] Diferenciar Flow-based frente a Proxy-based en consumo de RAM, latencia y capacidades disponibles.
- [ ] Explicar qué visibilidad ofrece Certificate Inspection (SNI) frente a Deep SSL Inspection (payload completo).
- [ ] Configurar una política con `utm-status enable`, `ssl-ssh-profile`, `ips-sensor` y `application-list`.
- [ ] Verificar la versión de motores y firmas con `diagnose autoupdate versions` y probar excepciones SSL.
