---
title: "Análisis Forense PCAP (Credenciales Clear-Text) y Detección IDS con Suricata"
order: 8
duration: 45
objectives:
  - "Extraer credenciales en claro (Telnet, FTP, HTTP Basic Auth, SNMP) y archivos transferidos desde capturas `.pcap` usando `tshark`."
  - "Escribir reglas personalizadas en **Suricata IDS** para alertar ante escaneos Nmap, fuerza bruta o tráfico sospechoso en tiempo real."
  - "Integrar la lectura de logs JSON (`eve.json`) para correlación de incidentes."
examTopics: ["KALI-4.1", "PCAP-Forensics", "Suricata-IDS"]
lab: "kali-10-blue-team-suricata-ids-hardening"
quiz:
  - q: "¿Qué comando de `tshark` reconstruye la conversación completa TCP (stream #0) para leer una sesión Telnet o HTTP sin interfaz gráfica?"
    options:
      - "`tshark -r captura.pcap -q -z follow,tcp,ascii,0`"
      - "`tshark -D`"
      - "`nmap --follow-tcp`"
      - "`hydra -f captura.pcap`"
    answer: 0
    explain: "El estadístico `-z follow,tcp,ascii,0` equivale exactamente al 'Follow TCP Stream' de Wireshark."
  - q: "¿Qué archivo genera **Suricata** por defecto en formato JSON estructurado ideal para ingestarlo en SIEM o analizarlo con `jq`?"
    options:
      - "`/var/log/suricata/eve.json`"
      - "`/etc/shadow`"
      - "`/boot/grub.cfg`"
      - "`/var/log/lastlog`"
    answer: 0
    explain: "`eve.json` contiene alertas IDS, metadatos DNS, TLS, HTTP y flujos estructurados."
  - q: "¿Qué hace la siguiente regla Suricata: `alert tcp any any -> $HOME_NET 23 (msg:\"TELNET INSECURE DETECTED\"; flags:S; sid:1000001; rev:1;)`?"
    options:
      - "Emite una alerta cuando cualquier origen inicia un paquete TCP SYN (`flags:S`) hacia el puerto 23 (Telnet) de la red protegida"
      - "Bloquea DNS en la subred"
      - "Reinicia el firewall FortiGate"
      - "Cifra la sesión Telnet"
    answer: 0
    explain: "Cada regla Suricata combina cabecera (acción, protocolo, red/puerto origen -> destino) y opciones (`msg`, `flags`/`content`, `sid`)."
  - q: "¿Cuál es la diferencia esencial entre desplegar Suricata en modo **IDS** frente a modo **IPS**?"
    options:
      - "IDS inspecciona una copia pasiva (SPAN/tap) y solo alerta; IPS opera inline (NFQUEUE/AF_PACKET) pudiendo ejecutar `drop` activo sobre paquetes maliciosos"
      - "IPS no utiliza firmas de reglas"
      - "IDS bloquea todo tráfico HTTPS"
      - "No existe diferencia operativa"
    answer: 0
    explain: "Un IDS detecta sin riesgo de interrumpir producción; un IPS filtra en línea descartando ataques antes de que alcancen el destino."
---
## El Valor de las Evidencias en Capa de Paquetes
Durante un ejercicio **Purple Team** (ataque controlado + validación defensiva), la prueba definitiva no termina cuando corre el script de ataque, sino al comprobar qué rastro dejó en los sensores:

## Extracción Rápida con `tshark`
```bash
# Detectar logins HTTP Basic Auth o Telnet
tshark -r incidente.pcap -Y "http.authorization or ftp.request.command == PASS or telnet"
# Leer flujo completo
tshark -r incidente.pcap -q -z follow,tcp,ascii,0
```

## Despliegue de Reglas Custom en Suricata IDS
En `/etc/suricata/rules/local.rules`:
```text
alert tcp any any -> any 23 (msg:"ALERTA: Intento de acceso Telnet texto claro"; flags:S; sid:1000101; rev:1;)
alert tcp any any -> any any (msg:"ALERTA: Deteccion cadena Nmap scripting"; content:"Nmap Scripting Engine"; nocase; sid:1000102; rev:1;)
```
Tras recargar Suricata y lanzar las pruebas desde Kali/Ubuntu Audit, inspeccionamos las alertas estructuradas en tiempo real:
```bash
tail -f /var/log/suricata/fast.log
jq 'select(.event_type=="alert") | {timestamp, src_ip, dest_ip, alert: .alert.signature}' /var/log/suricata/eve.json
```
