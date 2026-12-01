# Seguridad de DHCP y ARP (DHCP Snooping + DAI)

## Objetivos

- Comprender la amenaza de servidores DHCP no autorizados (*Rogue DHCP Servers*).
- Habilitar DHCP Snooping y clasificar puertos en Confiables (*Trusted*) y No Confiables (*Untrusted*).
- Comprender los ataques de envenenamiento de caché ARP (*ARP Poisoning / Man-in-the-Middle*).
- Implementar Dynamic ARP Inspection (DAI) para interceptar e inspeccionar paquetes ARP contra la tabla de DHCP Snooping.

## Topología

```text
               [ R1-DHCP (Servidor Confiable) ]
                             | Gi0/0 (Puerto TRUSTED)
               [        SW1 (Switch L2)        ]
                  /                         \
     Gi0/1 (UNTRUSTED)                   Gi0/2 (UNTRUSTED)
                /                             \
        [ PC1 (Cliente) ]             [ PC2 (Cliente) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP |
|---|---|---|
| R1-DHCP | Gi0/0 | 192.168.10.1/24 |
| PC1 | Eth0 | DHCP |
| PC2 | Eth0 | DHCP |

## Tareas

### Tarea 1 — Configuración de DHCP Snooping en SW1
1. Habilita DHCP Snooping: `ip dhcp snooping`.
2. Actívalo en la VLAN: `ip dhcp snooping vlan 10`.
3. En Gi0/0 (hacia R1): `ip dhcp snooping trust`.
4. En interfaces no confiables (Gi0/1 y Gi0/2) limita la tasa para prevenir agotamiento:
   - `ip dhcp snooping limit rate 15`
5. Desactiva opción 82 si no se utiliza relay: `no ip dhcp snooping information option`.

### Tarea 2 — Configuración de Dynamic ARP Inspection (DAI)
1. Activa DAI en la VLAN: `ip arp inspection vlan 10`.
2. En Gi0/0 (hacia el gateway): `ip arp inspection trust`.

## Verificación

- `show ip dhcp snooping` confirmando interfaces confiables.
- `show ip dhcp snooping binding` mostrando las vinculaciones IP-MAC-VLAN aprendidas.
- `show ip arp inspection` para ver paquetes ARP analizados y descartados.

## Preguntas de repaso

1. ¿Qué tipo de mensajes DHCP descartan los puertos "Untrusted" en DHCP Snooping?
   *Descartan mensajes emitidos exclusivamente por servidores DHCP, tales como DHCP Offer, DHCP Acknowledge (ACK) y DHCP NAK.*
2. ¿De dónde obtiene DAI la información legítima para validar las respuestas ARP gratuitas?
   *De la base de datos de vinculaciones construida automáticamente por DHCP Snooping (o de listas ARP ACL estáticas).*
3. ¿Qué mecanismo evita que un atacante genere una denegación de servicio inundando el switch con peticiones ARP?
   *El límite de tasa de paquetes ARP por segundo en puertos untrusted (`ip arp inspection limit rate`).*
