# Configuración básica y verificación

## Objetivos

- Navegar la CLI de Cisco IOS en modo usuario, privilegiado y configuración.
- Aplicar contraseñas de enable, consola y vty, y cifrar las contraseñas en texto claro.
- Asignar direccionamiento IPv4 y verificar conectividad con ping.
- Guardar la configuración en NVRAM.

## Topología

Tres nodos en GNS3:

```text
PC1 (Ethernet0) --- Gi0/1 [SW1] Gi0/0 --- Gi0/0 [R1]
```

- R1 es un router vIOS L3.
- SW1 es un switch vIOS L2; no requiere configuración de VLAN para este laboratorio.
- PC1 es una VPCS.

Credenciales de la práctica: `enable secret class`, contraseña de consola y vty `cisco`.

## Direccionamiento

| Equipo | Interfaz | Dirección | Gateway |
|---|---|---|---|
| R1 | Gi0/0 | 192.168.10.1/24 | — |
| PC1 | Ethernet0 | 192.168.10.10/24 | 192.168.10.1 |
| SW1 | Gi0/0, Gi0/1 | Sin IP (capa 2) | — |

## Tareas

### Tarea 1 — Preparar el router

1. Abre la consola de R1 y entra en modo privilegiado.
2. Configura el hostname, el enable secret y las contraseñas de consola y vty.
3. Cifra las contraseñas y agrega un banner.

```text
enable
configure terminal
hostname R1
enable secret class
service password-encryption
banner motd #Acceso autorizado solo a personal de red#
line console 0
 password cisco
 login
 exit
line vty 0 4
 password cisco
 login
 exit
```

### Tarea 2 — Configurar la interfaz LAN

```text
interface GigabitEthernet0/0
 description Enlace a SW1
 ip address 192.168.10.1 255.255.255.0
 no shutdown
 exit
```

### Tarea 3 — Preparar el switch

En SW1 configura hostname, enable secret y contraseñas. No asignes IP al switch en este laboratorio.

```text
enable
configure terminal
hostname SW1
enable secret class
service password-encryption
line console 0
 password cisco
 login
 exit
line vty 0 4
 password cisco
 login
 exit
interface range GigabitEthernet0/0 - 1
 no shutdown
 exit
```

### Tarea 4 — Configurar PC1

En la consola de VPCS:

```text
ip 192.168.10.10 255.255.255.0 192.168.10.1
save
show ip
```

### Tarea 5 — Guardar y probar

```text
R1# copy running-config startup-config
PC1> ping 192.168.10.1
```

El ping debe responder 5 de 5. Si falla, revisa que Gi0/0 esté `up/up`, que la IP y máscara de PC1
sean correctas y que el gateway coincida con R1.

## Verificación

En R1:

```text
show ip interface brief
show running-config | include hostname
show running-config | include enable secret
show ip arp
```

En SW1:

```text
show running-config | include hostname
show interfaces status
show mac address-table
```

En PC1:

```text
show ip
ping 192.168.10.1
```

Resultados esperados:

- R1 y SW1 muestran su hostname.
- Gi0/0 de R1 está `up/up` con 192.168.10.1.
- La tabla MAC de SW1 aprende la MAC de R1 en Gi0/0 y la de PC1 en Gi0/1.
- PC1 responde al ping del gateway.

## Preguntas de repaso

1. ¿Qué diferencia hay entre `enable secret` y `enable password`?
2. ¿Por qué el switch no necesita una IP para reenviar tráfico entre PC1 y R1?
3. ¿Qué comando guarda la configuración y en qué memoria se almacena?
4. Si el ping falla, ¿qué tres verificaciones harías primero?
