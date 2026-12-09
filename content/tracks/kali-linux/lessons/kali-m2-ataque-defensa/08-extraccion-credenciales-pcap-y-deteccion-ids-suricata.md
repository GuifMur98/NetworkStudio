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
## Para qué sirve este tema

Durante un ejercicio **Purple Team** —donde el equipo ofensivo ejecuta pruebas controladas y el equipo defensivo valida la visibilidad de sus sensores—, la evaluación no termina cuando el script de ataque tiene éxito o es bloqueado. El objetivo real es verificar **qué rastro dejó el tráfico en la red** y **si las reglas de detección lo alertaron a tiempo**. Combinar análisis forense de paquetes con **`tshark`** (para extraer credenciales en claro y artefactos desde archivos `.pcap`) junto con **`Suricata IDS/IPS`** y correlación JSON en **`eve.json`** proporciona visibilidad completa sobre la red.

## Comparativa operativa: `tshark` forense frente a Suricata IDS e IPS

| Herramienta / Modo | Cómo inspecciona | Acción sobre el tráfico | Uso principal en Purple / Blue Team |
| :--- | :--- | :--- | :--- |
| **`tshark` (offline `.pcap`)** | Lee capturas completas post-incidente o por sesión `tcpdump` | Pasivo (análisis forense) | Extraer contraseñas claras, reconstruir streams TCP y exportar archivos |
| **Suricata modo IDS** | Inspecciona una copia mediante puerto SPAN/TAP o interfaz local | Pasivo (`alert` en `fast.log` y `eve.json`) | Detección continua sin riesgo de introducir latencia ni cortar tráfico legítimo |
| **Suricata modo IPS** | Opera en línea (*inline* vía `NFQUEUE` o `AF_PACKET`) | Activo (`drop` / `reject` en tiempo real) | Bloqueo automático de exploits, escaneos y tráfico C2 antes de alcanzar destino |

## Forense de paquetes con `tshark`: extracción de credenciales y streams

Cuando se audita una red que todavía utiliza protocolos heredados sin cifrado (Telnet, FTP, HTTP Basic Auth o SNMPv2c), `tshark` permite automatizar la búsqueda de fugas de credenciales sin necesidad de abrir la interfaz gráfica de Wireshark:

```bash
# 1. Filtrar rápidamente intentos de autenticación en claro (HTTP Basic, FTP, Telnet, SNMP)
tshark -r incidente.pcap -Y "http.authorization or ftp.request.command == USER or ftp.request.command == PASS or telnet or snmp.community"

# 2. Decodificar y extraer cabeceras Authorization Base64 en HTTP
tshark -r incidente.pcap -Y "http.authorization" -T fields -e ip.src -e ip.dst -e http.authorization

# 3. Listar todos los flujos TCP presentes y reconstruir la conversación del stream 0
tshark -r incidente.pcap -T fields -e tcp.stream | sort -nu
tshark -r incidente.pcap -q -z follow,tcp,ascii,0

# 4. Exportar automáticamente objetos transferidos por HTTP (archivos, scripts, binarios)
mkdir -p /tmp/objetos_http
tshark -r incidente.pcap --export-objects http,/tmp/objetos_http -q
```

Con `-z follow,tcp,ascii,0` reconstruyes exactamente el diálogo completo cliente-servidor (usuario, contraseña `enable` y salida de `show running-config` si fue una sesión Telnet), mientras que `--export-objects http,/tmp/objetos_http` extrae ficheros descargados por un atacante para calcular su hash SHA-256.

## Reglas personalizadas en Suricata IDS y correlación con `eve.json`

**Suricata** evalúa firmas multi-hilo sobre flujos L4 y protocolos L7 ya decodificados (`http`, `dns`, `tls`, `ssh`). Cada regla se compone de cabecera (`acción protocolo src_ip src_port -> dst_ip dst_port`) y opciones entre paréntesis (`msg`, `flow`, `content`, `flags`, `sid`, `rev`).

En `/etc/suricata/rules/local.rules` añadimos firmas propias para detectar acceso Telnet no autorizado, cadenas características de scripts NSE de Nmap y ráfagas de fuerza bruta SSH:

```text
# 1. Alertar ante cualquier intento de conexión TCP SYN hacia puerto 23 (Telnet)
alert tcp any any -> $HOME_NET 23 (msg:"LOCAL-POLICY Intento de acceso Telnet texto claro"; flow:to_server; flags:S; threshold:type limit, track by_src, count 1, seconds 60; classtype:policy-violation; sid:1000101; rev:1;)

# 2. Detectar User-Agent o payload de Nmap Scripting Engine en HTTP
alert http any any -> $HOME_NET any (msg:"LOCAL-SCAN User-Agent Nmap Scripting Engine detectado"; http.user_agent; content:"Nmap Scripting Engine"; nocase; classtype:web-application-attack; sid:1000102; rev:1;)

# 3. Detectar transferencia FTP con contraseña en claro
alert ftp any any -> any any (msg:"LOCAL-CREDENTIAL Envio de PASS en FTP sin cifrado"; content:"PASS "; nocase; depth:5; classtype:policy-violation; sid:1000103; rev:1;)
```

Es buena práctica validar siempre la sintaxis de reglas antes de recargar el demonio y verificar las alertas en `fast.log` y en el registro estructurado **`/var/log/suricata/eve.json`** mediante `jq`:

```bash
# Validar configuración y reglas sin errores de sintaxis (sid duplicados o sintaxis inválida)
sudo suricata -T -c /etc/suricata/suricata.yaml
sudo systemctl reload suricata

# Probar alerta en vivo contra PCAP guardado o interfaz activa
sudo suricata -r incidente.pcap -l /tmp/suricata_test -S /etc/suricata/rules/local.rules

# Consultar alertas y metadatos HTTP/DNS en formato JSON con jq
tail -f /var/log/suricata/fast.log
jq -c 'select(.event_type=="alert") | {timestamp, src_ip, dest_ip, dest_port, sig: .alert.signature, sid: .alert.signature_id}' /var/log/suricata/eve.json
```

La potencia de `eve.json` radica en que no solo almacena alertas (`event_type: "alert"`), sino también telemetría continua de consultas **DNS**, handshakes **TLS** (SNI y JA3), peticiones **HTTP** y estadísticas de flujo, lo que permite ingestar el archivo directamente en Elasticsearch, Wazuh o Splunk para correlación SIEM.

## Errores comunes

- **Reutilizar el mismo `sid` en dos reglas personalizadas:** Suricata rechaza la carga de las reglas con `Duplicate signature ID` si dos firmas comparten identificador; reserva el rango `1000000–1999999` para reglas locales únicas e incrementa `rev` al editarlas.
- **No especificar la variable `$HOME_NET` correctamente en `suricata.yaml`:** si tu red de laboratorio es `10.88.0.0/16` y `HOME_NET` conserva solo `192.168.0.0/16`, las reglas que usan `-> $HOME_NET` nunca dispararán alertas.
- **Buscar cadenas dentro de tráfico HTTPS/SSH cifrado con `content:` en reglas L4:** sobre puertos cifrados como TLS 443 o SSH 22, Suricata únicamente puede inspeccionar metadatos del handshake (`tls.sni`, `ja3.hash`, `ssh.software`) o tasas de conexión (`threshold`), no el contenido interno de la sesión.
- **Ejecutar `suricata -T` olvidando probar luego la regla contra tráfico real:** una regla sintácticamente válida puede no coincidir nunca si usa un `depth`/`offset` mal calculado o dirección `to_server` invertida.

## Checklist antes de avanzar

- [ ] Extraer credenciales en texto claro y reconstruir flujos completos con `tshark -q -z follow,tcp,ascii,<id>`.
- [ ] Exportar objetos HTTP transferidos desde una captura `.pcap` usando `--export-objects`.
- [ ] Escribir reglas Suricata válidas con `sid` único, validarlas con `suricata -T` y recargar el sensor.
- [ ] Filtrar alertas y eventos de red en tiempo real desde `/var/log/suricata/eve.json` usando `jq`.
