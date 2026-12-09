# Solución — Hardening L2 contra Fugas CDP, DTP y BPDU Hijack

## Parte 1: Auditoría pasiva desde KALI-AUD

Antes de endurecer el puerto de acceso, verifica desde `KALI-AUD` la recepción de tramas de descubrimiento CDP en la dirección multicast `01:00:0c:cc:cc:cc`:

```bash
sudo tcpdump -nn -v -i ens3 -c 2 ether dst 01:00:0c:cc:cc:cc
```

## Parte 2: Hardening de puerto de acceso y trunk en SW-ACC

```text
enable
configure terminal
hostname SW-ACC
!
interface GigabitEthernet0/0
 description Uplink_SW-CORE
 switchport mode trunk
 switchport nonegotiate
 no shutdown
!
interface GigabitEthernet0/1
 description Puerto_Acceso_KALI-AUD
 switchport mode access
 switchport nonegotiate
 no cdp enable
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
!
end
copy running-config startup-config
```

## Explicación técnica y verificación

1. **Mitigación de fuga de información (`no cdp enable`)**: Desactiva la emisión de paquetes CDP únicamente en el puerto de usuario `Gi0/1`, impidiendo que `KALI-AUD` descubra versión de IOS, nombre de equipo, plataforma o IP de gestión sin afectar la visibilidad en el enlace troncal `Gi0/0` hacia `SW-CORE`.
2. **Mitigación de Switch Spoofing / VLAN Hopping (`switchport mode access` + `switchport nonegotiate`)**: Fija el puerto en modo acceso y suprime las tramas DTP, bloqueando intentos de negociar un trunk dinámico desde el host conectado.
3. **Mitigación de BPDU Hijack (`portfast` + `bpduguard enable`)**: `portfast` acelera el paso a *Forwarding*, mientras que `bpduguard` coloca `Gi0/1` en estado `err-disabled` de inmediato si detecta cualquier trama BPDU maliciosa inyectada por un atacante.

Verifica con `show running-config interface GigabitEthernet0/1` y confirma en `KALI-AUD` que `tcpdump` ya no recibe anuncios CDP.
