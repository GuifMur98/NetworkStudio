# Solución: Telemetría con Flexible NetFlow v9

## Configuración de R1
```cisco
configure terminal
hostname R1
!
flow record REC-V4
 match ipv4 source address
 match ipv4 destination address
 match transport destination-port
 collect counter bytes
 collect counter packets
!
flow exporter EXP-COLLECTOR
 destination 10.1.12.2
 transport udp 9995
 export-protocol netflow-v9
!
flow monitor FLOW-MON-1
 record REC-V4
 exporter EXP-COLLECTOR
 cache timeout active 60
 cache timeout inactive 15
!
interface Loopback0
 ip address 10.15.1.1 255.255.255.252
!
interface Gi0/0
 ip address 10.1.12.1 255.255.255.252
 ip flow monitor FLOW-MON-1 input
 no shutdown
!
interface Gi0/1
 ip address 10.15.13.1 255.255.255.252
 no shutdown
end
```

## Configuración de R2 y R3
```cisco
! --- R2 ---
configure terminal
hostname R2
interface Loopback0
 ip address 10.15.2.1 255.255.255.252
interface Gi0/0
 ip address 10.1.12.2 255.255.255.252
 no shutdown
end

! --- R3 ---
configure terminal
hostname R3
interface Loopback0
 ip address 10.15.3.1 255.255.255.252
interface Gi0/1
 ip address 10.15.13.2 255.255.255.252
 no shutdown
end
```

## Explicación técnica y verificación
Flexible NetFlow desacopla la definición de campos (`REC-V4`), el destino de exportación (`EXP-COLLECTOR`) y la instancia de ejecución (`FLOW-MON-1`). Al aplicar `ip flow monitor FLOW-MON-1 input` en `Gi0/0`, cada paquete entrante se agrupa por IP origen, IP destino y puerto destino, incrementando los contadores de bytes y paquetes en la caché del router. Al expirar el temporizador activo o inactivo, los registros se envían en datagramas NetFlow v9 por UDP/9995 hacia `10.1.12.2`. Con `show flow monitor` en `R1` se verifica la correcta asociación de `FLOW-MON-1`.
