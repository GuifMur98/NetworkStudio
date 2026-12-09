# Solución: NETCONF y RESTCONF: configura el router con modelos YANG

## Configuración de R1
```cisco
configure terminal
hostname R1
!
ip domain-name yang.local
crypto key generate rsa modulus 2048
username admin privilege 15 secret cisco
!
ip http server
ip http secure-server
ip http authentication local
! En Cisco IOS-XE activar adicionalmente:
! netconf-yang
! restconf
!
interface Gi0/0
 ip address 10.22.1.2 255.255.255.252
 no shutdown
!
interface Loopback0
 ip address 10.22.2.1 255.255.255.252
end
```

## Consulta RESTCONF desde CTRL-LINUX
```bash
curl -k -u admin:cisco \
  -H "Accept: application/yang-data+json" \
  https://10.22.1.2/restconf/data/ietf-interfaces:interfaces
```

## Explicación técnica y verificación
La habilitación de `ip http secure-server` junto con `ip http authentication local` y el usuario `admin` de privilegio `15` establece el plano de acceso seguro sobre HTTPS para servicios API y gestión web en `R1` (complementado con `netconf-yang` y `restconf` en imágenes IOS-XE). Las peticiones RESTCONF desde `CTRL-LINUX` mapean rutas URI hacia nodos del árbol YANG como `ietf-interfaces:interfaces`, devolviendo objetos JSON tipados en lugar de texto libre. Ejecutando `show running-config | include netconf|restconf|http` en `R1` se verifica `ip http secure-server`.
