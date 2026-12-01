# Ruta por defecto hacia el ISP

## Objetivos

- Configurar una ruta estática por defecto (*default route* 0.0.0.0/0) en Cisco IOS.
- Identificar el concepto de *Gateway of last resort*.
- Simular recursos de Internet mediante interfaces Loopback.
- Verificar el reenvío de tráfico no específico hacia el proveedor.

## Topología

```text
[PC1 (Cliente)] --- (Gi0/1) [ R1 (Router de Borde) ] (Gi0/0) === (Gi0/0) [ ISP ] --- (Lo0: 8.8.8.8/32)
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP | Máscara |
|---|---|---|---|
| R1 | Gi0/0 | 203.0.113.2 | 255.255.255.252 (/30) |
| R1 | Gi0/1 | 192.168.1.1 | 255.255.255.0 (/24) |
| ISP | Gi0/0 | 203.0.113.1 | 255.255.255.252 (/30) |
| ISP | Loopback0 | 8.8.8.8 | 255.255.255.255 (/32) |
| PC1 | Eth0 | 192.168.1.10 | 255.255.255.0 (/24) |

## Tareas

### Tarea 1 — Configuración del ISP
1. Configura Gi0/0 con 203.0.113.1/30.
2. Crea `interface Loopback0` con IP 8.8.8.8 255.255.255.255.
3. Agrega la ruta hacia la LAN del cliente: `ip route 192.168.1.0 255.255.255.0 203.0.113.2`.

### Tarea 2 — Configuración de R1
1. Configura Gi0/0 y Gi0/1 con sus IPs correspondientes.
2. Configura la ruta por defecto: `ip route 0.0.0.0 0.0.0.0 203.0.113.1`.

### Tarea 3 — Verificación
1. En R1 ejecuta: `show ip route` y confirma la línea: `Gateway of last resort is 203.0.113.1 to network 0.0.0.0`.
2. Desde PC1 haz ping a 8.8.8.8.

## Verificación

- `show ip route` en R1 confirmando la ruta `S* 0.0.0.0/0 [1/0] via 203.0.113.1`.
- `ping 8.8.8.8` desde PC1.

## Preguntas de repaso

1. ¿Qué representa la dirección de red 0.0.0.0 con máscara 0.0.0.0 en enrutamiento IPv4?
   *Representa cualquier destino IP no especificado en la tabla de enrutamiento.*
2. ¿Por qué se denomina "Gateway of last resort"?
   *Porque si un paquete no coincide con ninguna ruta más específica (/32, /24, /16, etc.), el router lo enviará obligatoriamente a este gateway antes de descartarlo.*
3. ¿Qué símbolo precede a la ruta por defecto en la salida de `show ip route` de Cisco IOS?
   *El asterisco (`*`), denotando que es una ruta candidata por defecto (ej. `S*`).*
