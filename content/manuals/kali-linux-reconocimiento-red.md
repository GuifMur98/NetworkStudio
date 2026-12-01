---
title: "Kali Linux · Guía Integrada: Reconocimiento y Auditoría de Red Cisco (9 Ejercicios)"
order: 26
category: "Ciberseguridad"
description: "Guía práctica de 9 ejercicios reales de auditoría sobre topologías Cisco IOS: descubrimiento Nmap, traceroute, fingerprinting HTTP, Nikto, Gobuster, Wireshark y mitigación con ACLs."
readTimeMinutes: 40
---

# Guía Integrada: Kali Linux — Reconocimiento de una Red Cisco

Esta guía cubre los **9 ejercicios oficiales de laboratorio de ciberseguridad ofensiva y defensiva** ejecutados desde una estación **Kali Linux** frente a una infraestructura corporativa Cisco IOS con servidor web interno.

---

## Ejercicio 1 — Conoce tu Propia Red
Antes de auditar cualquier objetivo, identifica tu interfaz de red, dirección IP, máscara, puerta de enlace predeterminada y servidores DNS asignados:

```bash
ip addr show
ip route show
cat /etc/resolv.conf
```

---

## Ejercicio 2 — Descubre los Equipos Activos de la LAN (`nmap`)
Realiza un barrido Ping Sweep (`-sn`) sin escanear puertos para enumerar los hosts vivos en el segmento:

```bash
nmap -sn 192.168.10.0/24
# Escaneo ARP en el mismo segmento L2 (aún más rápido y difícil de bloquear por firewalls L3)
sudo arp-scan --localnet
```

---

## Ejercicio 3 — Traza el Camino hasta el Servidor (`traceroute`)
Identifica cada salto L3 (routers intermedios, TTL expirados) entre Kali y el servidor objetivo:

```bash
traceroute -n 172.16.50.10
# Alternativa usando paquetes TCP SYN al puerto 80 para atravesar firewalls que filtran ICMP/UDP
sudo traceroute -T -p 80 -n 172.16.50.10
```

---

## Ejercicio 4 — Puertos Abiertos, Servicios y Versiones
Ejecuta un escaneo TCP SYN furtivo combinado con detección de versiones de servicio (`-sV`) y sistema operativo (`-O`):

```bash
sudo nmap -sS -sV -O -p 21,22,23,80,443,8080 172.16.50.10
```
Observa si puertos de administración en texto plano como **Telnet (23)** o **HTTP (80)** permanecen expuestos.

---

## Ejercicio 5 — Huella del Servidor Web (`curl`, `whatweb`)
Extrae las cabeceras HTTP del servidor para conocer el software (`Apache`, `nginx`, `IIS`), frameworks y versiones expuestas:

```bash
curl -I http://172.16.50.10
whatweb -v http://172.16.50.10
```

---

## Ejercicio 6 — Escáner de Vulnerabilidades Web (`nikto`)
Ejecuta un análisis automatizado buscando configuraciones inseguras, cabeceras faltantes y archivos sensibles olvidados:

```bash
nikto -h http://172.16.50.10
```

---

## Ejercicio 7 — Búsqueda de Directorios Ocultos (`gobuster`)
Realiza fuerza bruta de rutas (`/admin`, `/backup`, `/.git`, `/config`) mediante diccionarios estándar de Kali:

```bash
gobuster dir -u http://172.16.50.10 -w /usr/share/wordlists/dirb/common.txt -t 20
```

---

## Ejercicio 8 — Demostración: Por Qué Telnet es Inseguro (`Wireshark` / `tshark`)
Inicia una captura en la interfaz (`eth0`) filtrando `tcp.port == 23` y realiza un inicio de sesión por Telnet hacia el router Cisco (`telnet 192.168.10.1`):

```bash
sudo tshark -i eth0 -f "tcp port 23" -Y "telnet"
```
Con la opción **Follow TCP Stream** en Wireshark verás las credenciales de usuario y contraseña carácter por carácter **en texto plano legible**. Por eso en Cisco IOS es obligatorio migrar a **SSHv2**.

---

## Ejercicio 9 — Ahora Defiende (Endurecimiento con ACL en el Router Cisco)
Pasa al rol de Blue Team en el router de borde Cisco IOS:
1. Bloquea escaneos y acceso a Telnet/SSH desde segmentos no autorizados mediante una ACL extendida.
2. Desactiva Telnet en las líneas VTY permitiendo únicamente SSH:

```cisco
Router(config)# ip access-list extended DEFENSA-PERIMETRAL
 Router(config-ext-nacl)# permit tcp 10.10.99.0 0.0.0.255 any eq 22
 Router(config-ext-nacl)# deny tcp any any eq 23 log
 Router(config-ext-nacl)# permit tcp any host 172.16.50.10 eq 443
 Router(config-ext-nacl)# deny ip any any log

Router(config)# line vty 0 4
 Router(config-line)# transport input ssh
```
Verifica desde Kali con `nmap` que el puerto 23 y los puertos administrativos ya aparecen como `filtered` o `closed`.
