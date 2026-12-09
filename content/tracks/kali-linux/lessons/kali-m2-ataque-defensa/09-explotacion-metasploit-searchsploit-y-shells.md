---
title: "Explotación Ética: SearchSploit, Metasploit Framework, Payloads y Estabilización TTY"
order: 9
duration: 50
objectives:
  - "Buscar, inspeccionar y adaptar pruebas de concepto públicas mediante `searchsploit` sin ejecutar código no verificado."
  - "Operar **Metasploit Framework** (`msfconsole`) comprendiendo módulos `auxiliary`/`exploit`, `exploit/multi/handler` y payloads *staged* frente a *stageless*."
  - "Diferenciar canales *Bind* y *Reverse* bajo cortafuegos perimetrales y estabilizar sesiones Linux hasta obtener una terminal TTY completa."
examTopics: ["OSCP Exploits", "OSCP Shells"]
lab: "kali-11-explotacion-reverse-shell-y-postexplotacion"
quiz:
  - q: "¿Cuál es la diferencia arquitectónica principal entre un payload *staged* (`meterpreter/reverse_tcp`) y uno *stageless* (`shell_reverse_tcp`)?"
    options:
      - "El *staged* ejecuta primero un cargador mínimo (*stager*) que descarga la segunda etapa por red, mientras que el *stageless* contiene todo el código en un único binario."
      - "El *staged* únicamente funciona sobre UDP y el *stageless* solo sobre ICMP."
      - "El *stageless* requiere siempre una base de datos PostgreSQL activa en Kali Linux."
      - "El *staged* cifra automáticamente todo el tráfico con certificados TLS de Let's Encrypt."
    answer: 0
    explain: "En la nomenclatura de Metasploit, la barra `/` separa stager y stage, mientras que `_` indica un payload autocontenido en una sola pieza."
  - q: "¿Por qué suele fallar una conexión tipo *Bind Shell* al auditar un servidor ubicado detrás de un firewall corporativo o NAT?"
    options:
      - "Porque los firewalls bloquean por defecto las conexiones entrantes hacia puertos altos arbitrarios abiertos en el servidor objetivo."
      - "Porque el protocolo TCP prohíbe escuchar en puertos superiores al 1024."
      - "Porque `bind` solo funciona en interfaces inalámbricas en modo monitor."
      - "Porque Netcat no soporta conexiones salientes desde la estación Kali."
    answer: 0
    explain: "En un canal *bind*, el auditor debe iniciar la conexión entrante hacia el objetivo, lo que suele quedar bloqueado por reglas de perímetro o NAT."
  - q: "¿Qué función cumple el comando `searchsploit -x linux/remote/12345.py` antes de utilizar un PoC público en un entorno autorizado?"
    options:
      - "Abre e inspecciona el código fuente del script para auditar qué hace exactamente y verificar que no contenga acciones destructivas ni puerta trasera."
      - "Compila automáticamente el código fuente en un binario ELF de 64 bits."
      - "Lanza el módulo directamente contra la subred `192.168.0.0/16`."
      - "Actualiza el kernel del sistema operativo destino por SSH."
    answer: 0
    explain: "Nunca debe ejecutarse un PoC descargado sin leerlo línea por línea; `-x` permite examinarlo y `-m` copiarlo al directorio de trabajo."
  - q: "Durante la estabilización de una shell Linux limitada, ¿para qué se ejecuta `stty raw -echo; fg` después de suspender la sesión con `Ctrl+Z`?"
    options:
      - "Desactiva el eco local y pasa las teclas de control (`Ctrl+C`, flechas, tabulador) directamente a la pseudoterminal remota al traer el proceso al frente."
      - "Cambia la contraseña del usuario `root` en el servidor remoto."
      - "Habilita el reenvío X11 gráfico sobre el túnel TCP."
      - "Cierra todos los puertos UDP abiertos en la máquina atacante."
    answer: 0
    explain: "Sin `stty raw -echo`, pulsar `Ctrl+C` mataría el listener local de Netcat en lugar de interrumpir únicamente el proceso remoto."
---
## Para qué sirve este tema

Tras completar la enumeración de servicios, una auditoría autorizada (como OSCP PEN-200) requiere validar si una vulnerabilidad detectada es realmente explotable o si se trata de un falso positivo basado en versión. Para ello, el auditor combina bases locales de pruebas de concepto (`searchsploit`), plataformas modulares como **Metasploit Framework** y técnicas de gestión de sesiones interactivas. Comprender cómo se establece el canal de control frente a firewalls permite, al mismo tiempo, diseñar controles **Blue Team** sólidos sobre perímetro y endpoint.

## Búsqueda y adaptación segura de PoCs con SearchSploit

**SearchSploit** consulta el repositorio local de *Exploit-DB* en Kali Linux (`/usr/share/exploitdb`), permitiendo trabajar en redes aisladas. El flujo profesional nunca ejecuta un script a ciegas; exige revisar dependencias, lógica de red y efectos colaterales sobre el servicio objetivo.

```bash
# Buscar por servicio/versión, inspeccionar código (-x) y copiar al proyecto (-m)
searchsploit apache 2.4.49
searchsploit -x unix/remote/49757.py
searchsploit -m 49757
```

Al adaptar un PoC en laboratorio controlado se validan cuatro aspectos esenciales:
1. **Integridad:** confirmar ausencia de comandos ocultos, URLs externas sospechosas o acciones destructivas (`rm`, borrado de registros o reinicios).
2. **Parámetros:** sustituir direcciones IP, puertos, rutas URI, intérprete (`python3` frente a `python2`) o cabeceras HTTP específicas del entorno auditado.
3. **Estabilidad:** evitar sobrescrituras repetitivas de memoria en demonios críticos que causen denegación de servicio no autorizada.
4. **Evidencia mínima:** verificar la vulnerabilidad de forma inocua antes de solicitar sesiones interactivas.

## Metasploit Framework: módulos y arquitectura de payloads

**Metasploit Framework** (`msfconsole`) organiza sus módulos por función. Los módulos `auxiliary` realizan descubrimiento o verificación sin desplegar carga de sesión (escáneres SMB, HTTP o validación de credenciales), mientras que los módulos `exploit` acoplan un vector con un `payload` encargado de abrir comunicación tras validar el fallo.

| Componente / Payload | Ejemplo de nomenclatura | Flujo de red y memoria | Ventajas y limitaciones prácticas |
| :--- | :--- | :--- | :--- |
| **Módulo `auxiliary`** | `auxiliary/scanner/ssh/ssh_version` | Interacción de protocolo sin carga remota | Bajo impacto; ideal para validar exposición previa |
| **Payload *Staged*** | `linux/x64/meterpreter/reverse_tcp` | Envía un *stager* mínimo y descarga el *stage* por TCP | Tamaño inicial mínimo; sensible a latencia y detección IPS |
| **Payload *Stageless*** | `linux/x64/shell_reverse_tcp` | Código autocontenido en una sola entrega | Más estable en enlaces lentos o con listeners simples (`nc`) |
| **Módulo `multi/handler`** | `exploit/multi/handler` | Espera conexiones entrantes o conecta a puertos *bind* | Obligatorio para recibir sesiones de PoCs externos |

Antes de ejecutar un módulo en `msfconsole`, conviene comprobar si soporta validación segura con `check` y revisar opciones obligatorias:

```text
msf6 > use exploit/multi/handler
msf6 exploit(multi/handler) > set PAYLOAD linux/x64/shell_reverse_tcp
msf6 exploit(multi/handler) > set LHOST 10.88.11.50
msf6 exploit(multi/handler) > set LPORT 4444
msf6 exploit(multi/handler) > show options
msf6 exploit(multi/handler) > run -j
```

El parámetro `-j` ejecuta el manejador en segundo plano como *job*, permitiendo gestionar múltiples sesiones mediante `sessions -l` y `sessions -i 1`. Los payloads *staged* exigen coincidencia exacta entre el emisor y `exploit/multi/handler`; cualquier discrepancia rompe la entrega de la segunda etapa y cierra la conexión al instante.

## Canales Bind vs Reverse y estabilización interactiva TTY

La elección entre un canal **Bind** y uno **Reverse** depende de la topología, NAT y filtrado del firewall perimetral:

| Criterio técnico | Bind Shell | Reverse Shell | Impacto para Blue Team |
| :--- | :--- | :--- | :--- |
| **Dirección TCP** | Auditor (`KALI-ATK`) -> Objetivo (`SRV-TARGET`) | Objetivo (`SRV-TARGET`) -> Auditor (`KALI-ATK`) | El tráfico saliente anómalo delata compromiso activo |
| **Tras NAT / Firewall** | Falla si el puerto entrante no está publicado | Atraviesa NAT y salidas permisivas (*egress*) | Exige *egress filtering* estricto por puerto y destino |
| **Riesgo operativo** | Expone un puerto abierto accesible a terceros | Conecta únicamente hacia la IP/puerto del auditor | Requiere firewall local (`nftables`) e IDS |

Una sesión recibida en `nc -lvnp 4444` carece de **pseudoterminal (PTY)** real: no ofrece autocompletado con `Tab`, historial con flechas ni manejo seguro de `Ctrl+C`. Para estabilizarla limpiamente en Linux con Python se aplica esta secuencia:

```bash
# 1. En la sesión remota: crear pseudoterminal interactiva
python3 -c 'import pty; pty.spawn("/bin/bash")'

# 2. Suspender con Ctrl+Z y pasar control de terminal en Kali
stty raw -echo; fg

# 3. En la TTY remota: definir tipo de terminal y dimensiones reales
export TERM=xterm-256color
stty rows 36 cols 132
```

Para el **Blue Team**, frenar esta fase exige romper la conectividad y la ejecución: aplicar **egress filtering** bloqueando conexiones salientes desde servidores hacia puertos arbitrarios (`4444`, `8443`), activar **fapolicyd** o control de aplicaciones, y monitorizar con `auditd` o EDR la creación de intérpretes (`python3`, `bash`, `nc`) como procesos hijos de demonios web (`www-data`, `nginx`).

## Errores comunes

- **Ejecutar scripts de `searchsploit` sin auditar el código fuente:** puede incluir sintaxis obsoleta de Python 2, rutas erróneas o acciones dañinas.
- **Mezclar un payload *stageless* con un handler *staged*:** provoca caídas inmediatas tras el *handshake* TCP inicial.
- **Pulsar `Ctrl+C` sobre una shell sin `stty raw -echo`:** termina el proceso local de `nc` y destruye la sesión abierta.
- **Definir `LHOST` con la interfaz equivocada:** en sistemas con `eth0` y `tun0`, el objetivo intentará conectar a una IP inalcanzable.

## Checklist antes de avanzar

- [ ] Inspeccionar un módulo con `searchsploit -x` y copiarlo localmente con `searchsploit -m`.
- [ ] Distinguir la nomenclatura `/` (*staged*) frente a `_` (*stageless*) en Metasploit.
- [ ] Configurar `exploit/multi/handler` en segundo plano (`run -j`) verificando `LHOST` y `LPORT`.
- [ ] Estabilizar una terminal Linux mediante `pty.spawn`, `Ctrl+Z`, `stty raw -echo; fg` y `TERM=xterm-256color`.
- [ ] Aplicar controles *egress filtering* para bloquear canales TCP salientes no autorizados.
