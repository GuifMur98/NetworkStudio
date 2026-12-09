# Seguridad de DHCP y ARP (Snooping + DAI)

## Objetivos

- Habilitar **DHCP Snooping** en `SW1` para bloquear servidores DHCP falsos (*Rogue DHCP*) y construir la tabla dinámica de enlaces IP-MAC-Puerto.
- Desactivar la inserción de la opción 82 (`no ip dhcp snooping information option`) para compatibilidad en entornos sin *DHCP Relay*.
- Configurar puertos de confianza (`trust`) hacia el enlace ascendente del servidor DHCP y limitar la tasa de peticiones DHCP (`rate-limit`) en puertos de acceso.
- Activar **Dynamic ARP Inspection (DAI)** en las VLAN activas (`1,10`) para mitigar ataques *ARP Spoofing / MITM*.

## Topología

Un switch de acceso `SW1` atiende a dos estaciones finales y dispone de un puerto de subida (`Gi0/2`) hacia la red troncal donde reside el servidor DHCP legítimo:

- **Equipos**: `SW1` (`vios-l2`), `PC1` (`vpcs`) y `PC2` (`vpcs`).
- **Enlaces**:
  - `SW1` (`Gi0/0`, puerto `0`) ↔ `PC1` (`Ethernet0`, puerto `0`)
  - `SW1` (`Gi0/1`, puerto `1`) ↔ `PC2` (`Ethernet0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SW1` | `Gi0/2 (Uplink DHCP)` | `Trusted` | `—` |
| `SW1` | `Gi0/0, Gi0/1` | `Untrusted (Rate-limit 15 pps)` | `—` |

## Tareas

1. Habilita `ip dhcp snooping` de forma global y actívalo para las VLAN `1` y `10` en `SW1`.
2. Desactiva la inserción de la opción 82 con `no ip dhcp snooping information option` para evitar descartes cuando no existe un agente *relay* intermedio.
3. Configura el enlace ascendente `Gi0/2` como `ip dhcp snooping trust` y aplica un límite de `15` paquetes por segundo en los puertos de acceso `Gi0/0` y `Gi0/1`.
4. Activa `ip arp inspection vlan 1,10` y configura `Gi0/2` como `ip arp inspection trust`.

## Verificación

Ejecuta los siguientes comandos en `SW1` para confirmar ambos controles de capa 2:

- En `SW1`: `show ip dhcp snooping` (debe confirmar `Switch DHCP snooping is enabled` y el puerto `Gi0/2` como `Trusted`).
- En `SW1`: `show ip arp inspection` (debe listar las `Vlan` en estado `Enabled` y las estadísticas/confianza del puerto `Trusted`).

## Preguntas de repaso

1. **¿Por qué Dynamic ARP Inspection (DAI) depende directamente de DHCP Snooping?**
   Porque DAI valida la correspondencia IP-MAC de cada paquete ARP recibido en puertos *untrusted* consultando la base de datos dinámica (*DHCP Snooping Binding Table*) que DHCP Snooping construyó previamente.
2. **¿Qué ocurre si un atacante conecta un servidor DHCP falso en `Gi0/0` (puerto *untrusted*)?**
   El switch descarta inmediatamente cualquier mensaje `DHCPOFFER`, `DHCPACK` o `DHCPNAK` proveniente de un puerto no confiable, impidiendo que los clientes obtengan una puerta de enlace o DNS falsos.
3. **¿Por qué suele ejecutarse `no ip dhcp snooping information option` en redes locales sin *DHCP Relay*?**
   Porque por defecto el switch inserta la Opción 82 con la dirección `giaddr` en `0.0.0.0`, y muchos routers o servidores DHCP locales descartan paquetes con `giaddr=0.0.0.0` que ya traen Opción 82.
4. **¿Qué protege el comando `ip dhcp snooping limit rate 15` en los puertos de usuario?**
   Frena ataques de agotamiento del pool DHCP (*DHCP Starvation*), evitando que un host envíe cientos de peticiones `DHCPDISCOVER` por segundo con direcciones MAC falsificadas.
