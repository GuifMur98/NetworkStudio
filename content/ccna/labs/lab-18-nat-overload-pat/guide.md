# NAT Overload (PAT)

## Objetivos

- Diferenciar entre NAT estático, NAT dinámico y PAT (NAT Overload).
- Configurar interfaces internas (`inside`) y externas (`outside`).
- Crear una Lista de Control de Acceso (ACL) para identificar el tráfico a traducir.
- Habilitar la traducción de puertos con la palabra clave `overload`.
- Interpretar la tabla de traducciones NAT y estadísticas de tráfico.

## Topología

```text
[PC1 (192.168.1.10)] --- [ SW1 ] --- (Gi0/1 Inside) [   R1   ] (Gi0/0 Outside) === [ ISP ] --- (Lo0: 8.8.8.8)
[PC2 (192.168.1.20)] ---/                          (PAT Overload)
```

## Direccionamiento

| Dispositivo | Interfaz | IP | Rol NAT |
|---|---|---|---|
| R1 | Gi0/0 | 203.0.113.2/30 | NAT Outside |
| R1 | Gi0/1 | 192.168.1.1/24 | NAT Inside |
| ISP | Gi0/0 | 203.0.113.1/30 | ISP Gateway |
| ISP | Lo0 | 8.8.8.8/32 | Servidor Destino |

## Tareas

### Tarea 1 — Configuración Básica y Rutas
1. Configura IPs en R1 e ISP. En ISP crea Loopback0 con 8.8.8.8/32.
2. En R1 agrega la ruta por defecto: `ip route 0.0.0.0 0.0.0.0 203.0.113.1`.

### Tarea 2 — Configuración de PAT en R1
1. Designa el rol de las interfaces:
   - `interface GigabitEthernet0/1` -> `ip nat inside`
   - `interface GigabitEthernet0/0` -> `ip nat outside`
2. Crea la ACL que autoriza la LAN interna:
   - `access-list 1 permit 192.168.1.0 0.0.0.255`
3. Aplica la regla con sobrecarga:
   - `ip nat inside source list 1 interface GigabitEthernet0/0 overload`

### Tarea 3 — Verificación
1. En PC1: `ping 8.8.8.8`.
2. En PC2: `ping 8.8.8.8`.
3. En R1 ejecuta: `show ip nat translations`.

## Verificación

- `show ip nat translations` mostrando cómo PC1 y PC2 comparten la IP pública 203.0.113.2 con diferentes números de puerto TCP/UDP o IDs de ICMP.
- `show ip nat statistics` confirmando aciertos (*hits*) de traducción.

## Preguntas de repaso

1. ¿Cómo distingue PAT el tráfico de retorno hacia hosts internos que comparten una misma IP pública?
   *Asigna un número de puerto de capa de transporte (TCP/UDP) único a cada sesión interna.*
2. ¿Por qué el ISP no necesita una ruta de retorno hacia 192.168.1.0/24 en este laboratorio?
   *Porque todos los paquetes salen con la IP origen pública 203.0.113.2, la cual pertenece a la subred compartida del enlace punto a punto con el ISP.*
3. ¿Cuál es el límite teórico aproximado de conexiones concurrentes en PAT por cada IP pública?
   *Aproximadamente 65,000 puertos por protocolo (TCP y UDP).*
