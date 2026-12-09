# NAT Estático 1:1 (DMZ) y NAT Dinámico con Pool

## Objetivos
- Publicar un servidor interno mediante traducción estática uno a uno (`ip nat inside source static`).
- Configurar NAT dinámico mediante un pool de direcciones IP públicas y una ACL estándar.
- Diferenciar *Inside Local*, *Inside Global*, *Outside Local* y *Outside Global* en `show ip nat translations`.

## Topología
```text
[ SRV-DMZ ] ---- Gi0/1 [ R1-NAT ] Gi0/0 ---- Gi0/0 [ ISP (Lo0: 8.8.8.8) ]
[   PC1   ] ---- Gi0/2 [        ]
```

## Direccionamiento
| Dispositivo | Interfaz | IP / Máscara | Rol NAT |
| :--- | :--- | :--- | :--- |
| R1-NAT | Gi0/0 | 203.0.113.2/29 | `ip nat outside` |
| R1-NAT | Gi0/1 | 172.16.50.1/24 | `ip nat inside` |
| R1-NAT | Gi0/2 | 192.168.10.1/24 | `ip nat inside` |
| ISP | Gi0/0 | 203.0.113.1/29 | — |
| SRV-DMZ | Eth0 | 172.16.50.10/24 | Traducido a `203.0.113.5` |
| PC1 | Eth0 | 192.168.10.10/24 | Pool `203.0.113.3–4` |

## Tareas
1. Configura las interfaces y ruta por defecto `ip route 0.0.0.0 0.0.0.0 203.0.113.1` en `R1-NAT`.
2. Marca `Gi0/1` y `Gi0/2` como `ip nat inside` y `Gi0/0` como `ip nat outside`.
3. Crea la regla estática: `ip nat inside source static 172.16.50.10 203.0.113.5`.
4. Crea el pool `ip nat pool POOL-CORP 203.0.113.3 203.0.113.4 netmask 255.255.255.248`, `access-list 1 permit 192.168.10.0 0.0.0.255` y enlázalos con `ip nat inside source list 1 pool POOL-CORP`.

## Verificación
- Desde `ISP`, ejecuta `ping 203.0.113.5` para comprobar la accesibilidad al servidor DMZ.
- En `R1-NAT`, ejecuta `show ip nat translations` y `show ip nat statistics`.

## Preguntas de repaso

1. **¿Qué diferencia hay entre *Inside Local* e *Inside Global* en la tabla NAT?**
   *Inside Local es la dirección IP privada real del host interno (`172.16.50.10`), mientras que Inside Global es la dirección pública que lo representa hacia Internet (`203.0.113.5`).*
2. **¿Por qué se utiliza NAT estático 1:1 para `SRV-DMZ` en lugar de NAT dinámico?**
   *Porque permite que clientes externos inicien conexiones entrantes hacia una IP pública fija (`203.0.113.5`) que siempre traduce hacia el servidor interno.*
3. **¿Qué ocurre en NAT dinámico sin `overload` cuando todos los IPs del pool están asignados simultáneamente?**
   *Los paquetes de nuevos clientes internos no pueden traducirse y son descartados hasta que expire alguna entrada de traducción existente.*
4. **¿Qué papel cumple la ACL en `ip nat inside source list 1 pool POOL-CORP`?**
   *Define qué direcciones origen internas (`192.168.10.0/24`) son elegibles para recibir traducción utilizando el pool configurado.*
