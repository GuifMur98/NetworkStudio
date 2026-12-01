### Guía de los 9 Ejercicios (Red Team -> Blue Team)

1. **Conoce tu propia red**: `ip -c a && ip route`
2. **Ping sweep LAN**: `nmap -sn 192.168.10.0/24`
3. **Trazado hasta DMZ**: `traceroute -n 172.16.50.10`
4. **Detección de versiones**: `nmap -sS -sV -p 21,22,23,80,443,8080 172.16.50.10`
5. **Huella HTTP**: `curl -I http://172.16.50.10 && whatweb http://172.16.50.10`
6. **Nikto**: `nikto -h http://172.16.50.10`
7. **Gobuster**: `gobuster dir -u http://172.16.50.10 -w /usr/share/wordlists/dirb/common.txt`
8. **Wireshark sobre Telnet**: Haz clic derecho en el enlace `SW-LAN <-> R1-EDGE` -> *Iniciar Captura Wireshark*, ejecuta un `telnet 172.16.50.10` e inspecciona las tramas TCP en claro.
9. **Defensa en Router Cisco (`R1-EDGE`)**: Crea y aplica `DEFENSA-EDGE` bloqueando Telnet (`eq 23`) y restringiendo gestión hacia `SRV-WEB`.
