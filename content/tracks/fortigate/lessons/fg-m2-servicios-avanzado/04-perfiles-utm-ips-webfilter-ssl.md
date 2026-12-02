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

Un firewall L3/L4 tradicional deja pasar prácticamente todo por el puerto TCP `443`. Los perfiles **NGFW / UTM** de FortiOS añaden visibilidad e inspección de capa 7 directamente dentro de la Firewall Policy.

## 1. Perfiles UTM Principales

| Perfil UTM | Qué Analiza | Modo Recomendado |
| :--- | :--- | :--- |
| **Application Control** | Firmas L7 de aplicaciones (SaaS, P2P, SSH) | Flow o Proxy |
| **Web Filter** | Categorías URL, SNI TLS y listas permitidas/bloqueadas | Flow o Proxy |
| **IPS Sensor** | Firmas de exploits CVE y anomalías de protocolo | Flow (baja latencia) |
| **Antivirus** | Ficheros HTTP/SMTP/FTP/SMB contra malware | Flow / Proxy + Deep SSL |

```fortios
config firewall policy
    edit 20
        set name "LAN_INTERNET_UTM"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set utm-status enable
        set ssl-ssh-profile "certificate-inspection"
        set application-list "default"
        set ips-sensor "default"
        set nat enable
    next
end
```

## 2. Certificate Inspection vs Deep SSL Inspection

- **Certificate Inspection:** inspecciona certificado servidor y campo **SNI** en TLS ClientHello sin requerir CA instalada en endpoints.
- **Deep SSL Inspection:** actúa como proxy TLS re-firmando certificados; requiere distribuir la CA del FortiGate por GPO/MDM y exceptuar banca/salud por privacidad.

## Errores comunes

- Activar `utm-status enable` sin adjuntar un `ssl-ssh-profile`.
- Desplegar **Deep Inspection** sin instalar previamente el certificado raíz del FortiGate en navegadores clientes.

## Checklist antes de avanzar

- [ ] Explicar Flow-based vs Proxy-based en consumo y características.
- [ ] Diferenciar IPS de Antivirus y Application Control.
- [ ] Elegir entre Certificate Inspection y Deep SSL Inspection.
