# Solución: RESTCONF, NETCONF/YANG y Streaming Telemetry en Catalyst C8000v

## Configuración de C8K-1 (IOS-XE)
```cisco
configure terminal
hostname C8K-1
!
ip domain-name netops.lab
crypto key generate rsa modulus 2048
username netops privilege 15 secret Cisco123!
!
ip http server
ip http secure-server
ip http authentication local
restconf
netconf-yang
!
interface GigabitEthernet1
 ip address 10.90.0.1 255.255.255.0
 no shutdown
end
```

## Validación desde NETOPS-LINUX
```bash
# Verificar conectividad hacia C8K-1
ping -c 3 10.90.0.1

# Consultar modelo YANG ietf-interfaces vía RESTCONF (JSON)
curl -sk -u netops:Cisco123! \
  -H "Accept: application/yang-data+json" \
  https://10.90.0.1/restconf/data/ietf-interfaces:interfaces
```

## Explicación técnica y verificación
En Cisco Catalyst C8000v, los comandos globales `restconf` y `netconf-yang` inicializan los demonios de gestión YANG (`confd`, `ncsshd`, `restconfd`) sobre la pila IOS-XE. Combinado con `ip http secure-server`, `ip http authentication local` y el usuario `netops` de privilegio `15`, el router expone sus modelos estándar IETF y nativos Cisco por HTTPS (puerto 443) y SSH/NETCONF (puerto 830). Con `show platform software yang-management process` en `C8K-1` se comprueba que todos los procesos YANG están `Running`, y con `curl` desde `NETOPS-LINUX` se obtiene la estructura JSON de `ietf-interfaces`.
