# Subnetting con VLSM e implementación en routers

## Objetivos

- Diseñar un esquema de direccionamiento con Máscara de Subred de Longitud Variable (VLSM) sin desperdicio de direcciones.
- Configurar interfaces en routers Cisco con prefijos /25, /26 y /30.
- Establecer enrutamiento estático bidireccional entre subredes remotas.
- Comprobar la conectividad IP extremo a extremo entre hosts en subredes distintas.

## Topología

```text
[PC1] --- Gi0/1 [SW1] Gi0/0 --- (Gi0/1) [R1] (Gi0/0) === (Gi0/0) [R2] (Gi0/1) --- Gi0/0 [SW2] Gi0/1 --- [PC2]
```

- R1 y R2 son routers vIOS L3 conectados punto a punto mediante Gi0/0.
- LAN 1 (conectada a R1 Gi0/1) requiere hasta 100 hosts.
- LAN 2 (conectada a R2 Gi0/1) requiere hasta 50 hosts.
- El enlace WAN entre R1 y R2 requiere exactamente 2 hosts utilizables.

## Direccionamiento

| Equipo | Interfaz | Dirección IP | Máscara de Red | Default Gateway |
|---|---|---|---|---|
| R1 | Gi0/0 | 192.168.1.193 | 255.255.255.252 (/30) | — |
| R1 | Gi0/1 | 192.168.1.1 | 255.255.255.128 (/25) | — |
| R2 | Gi0/0 | 192.168.1.194 | 255.255.255.252 (/30) | — |
| R2 | Gi0/1 | 192.168.1.129 | 255.255.255.192 (/26) | — |
| PC1 | Eth0 | 192.168.1.10 | 255.255.255.128 (/25) | 192.168.1.1 |
| PC2 | Eth0 | 192.168.1.140 | 255.255.255.192 (/26) | 192.168.1.129 |

## Tareas

### Tarea 1 — Configuración de R1
1. Entra al modo privilegiado y accede al modo de configuración global.
2. Asigna el hostname R1.
3. Configura la interfaz Gi0/0 con la IP WAN 192.168.1.193 255.255.255.252.
4. Configura Gi0/1 con la IP de LAN 192.168.1.1 255.255.255.128.
5. Agrega una ruta estática hacia la LAN2 (192.168.1.128/26) usando como siguiente salto 192.168.1.194.

### Tarea 2 — Configuración de R2
1. Asigna el hostname R2.
2. Configura Gi0/0 con 192.168.1.194 255.255.255.252.
3. Configura Gi0/1 con 192.168.1.129 255.255.255.192.
4. Agrega una ruta estática hacia la LAN1 (192.168.1.0/25) usando como siguiente salto 192.168.1.193.

### Tarea 3 — Configuración de Clientes y Verificación
1. En PC1 ejecuta: `ip 192.168.1.10/25 192.168.1.1`
2. En PC2 ejecuta: `ip 192.168.1.140/26 192.168.1.129`
3. Haz ping desde PC1 a su gateway (192.168.1.1) y luego a PC2 (192.168.1.140).

## Verificación

- `show ip interface brief` en R1 y R2 para confirmar estado up/up y las direcciones IP configuradas.
- `show ip route static` en ambos routers para validar la presencia de las subredes remotas.
- `ping 192.168.1.140` desde PC1 confirmando respuesta exitosa de PC2.

## Preguntas de repaso

1. ¿Por qué se utiliza una máscara /30 en lugar de /24 en un enlace punto a punto?
   *Para conservar espacio de direccionamiento, ya que /30 provee exactamente 2 direcciones de host útiles.*
2. Si la LAN 2 necesitara crecer a 70 hosts, ¿qué prefijo CIDR mínimo debería emplearse?
   *Se requeriría un prefijo /25, ya que 2^7 - 2 = 126 hosts (un /26 solo soporta 62 hosts).*
3. ¿Qué comando de verificación en IOS muestra la máscara en formato decimal junto a la subred?
   *El comando `show ip route` o `show ip interface <nombre>`.*
