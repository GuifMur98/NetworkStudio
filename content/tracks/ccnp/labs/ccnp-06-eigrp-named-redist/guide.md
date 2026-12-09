# EIGRP Named Mode y redistribución mutua con OSPF

## Objetivos

- Implementar **EIGRP Named Mode** (`router eigrp CORP`) estructurado por familia de direcciones (`address-family ipv4 unicast autonomous-system 100`), `af-interface` y `topology base`.
- Configurar OSPFv2 en el dominio contiguo (`R2`–`R3`) y establecer a `R2` como ASBR de redistribución mutua.
- Aplicar métricas semilla (*seed metrics*) correctas al redistribuir hacia EIGRP (`metric 10000 100 255 1 1500`) y hacia OSPF (`subnets`).
- Prevenir bucles de realimentación de rutas (*route feedback*) mediante etiquetado con `route-map` (`set tag` / `match tag`).

## Topología

```text
   [ R1 (EIGRP AS 100) ] --- Gi0/0 --- Gi0/0 [ R2 (ASBR: EIGRP <-> OSPF) ] --- Gi0/1 --- Gi0/0 [ R3 (OSPF Area 0) ]
```

- **R1 (`vios-l3`)**: Router del dominio **EIGRP Named Mode (`CORP`, AS 100)**. Conectado a `R2` por `Gi0/0` (el enlace `Gi0/1` hacia `R3` permanece en `shutdown` para consolidar la frontera única en `R2`).
- **R2 (`vios-l3`)**: Router frontera (ASBR) que ejecuta EIGRP `CORP` por `Gi0/0` y OSPF `Area 0` por `Gi0/1`, realizando la redistribución bidireccional con control de etiquetas (*tags*).
- **R3 (`vios-l3`)**: Router del dominio **OSPFv2 (`Area 0`)**. Conectado a `R2` por `Gi0/0`.

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP | Dominio de enrutamiento |
|---|---|---|---|
| R1 | Lo0 | 10.6.1.1/30 | EIGRP AS 100 (`CORP`) |
| R1 | Lo1 | 192.168.100.1/24 | EIGRP AS 100 (`CORP`) |
| R1 | Gi0/0 | 10.6.12.1/30 | EIGRP AS 100 hacia R2 |
| R2 | Lo0 | 10.6.2.1/30 | EIGRP AS 100 (`CORP`) |
| R2 | Gi0/0 | 10.6.12.2/30 | EIGRP AS 100 hacia R1 |
| R2 | Gi0/1 | 10.6.23.1/30 | OSPF Area 0 hacia R3 |
| R3 | Lo0 | 10.6.3.1/30 | OSPF Area 0 |
| R3 | Lo1 | 172.16.30.1/24 | OSPF Area 0 |
| R3 | Gi0/0 | 10.6.23.2/30 | OSPF Area 0 hacia R2 |

## Tareas

1. **Direccionamiento IP y dominios IGP independientes**:
   - Configura las interfaces `Loopback0`, `Loopback1` (en `R1` y `R3`), `Gi0/0` y `Gi0/1` (dejando `Gi0/1` en `R1` y `R3` apagada).
   - En `R1` y `R2`, habilita `router eigrp CORP` en `address-family ipv4 unicast autonomous-system 100` con `eigrp router-id` y las sentencias `network` correspondientes.
   - En `R2` y `R3`, habilita `router ospf 1` para `Area 0` sobre el enlace `10.6.23.0/30` y las Loopbacks de `R3`.

2. **Redistribución mutua con métricas semilla y protección contra bucles**:
   - En `R2`, crea dos `route-map` con filtrado por etiquetas (`tag 100` para rutas originadas en EIGRP y `tag 200` para rutas originadas en OSPF) para evitar que las rutas redistribuidas regresen a su protocolo de origen.
   - Dentro de `router eigrp CORP` -> `address-family ipv4 unicast autonomous-system 100` -> `topology base`, redistribuye `ospf 1` especificando la métrica compuesta (`10000 100 255 1 1500`) y el `route-map` de entrada.
   - Dentro de `router ospf 1`, redistribuye `eigrp 100 subnets` aplicando el `route-map` correspondiente con `metric-type 2`.

3. **Verificación de adyacencias, tabla de enrutamiento y conectividad**:
   - Comprueba la vecindad EIGRP Named Mode en `R2` y la vecindad OSPF en `R2`/`R3`.
   - Verifica en `R1` la presencia de rutas externas EIGRP (`D EX`) hacia `172.16.30.0/24` y en `R3` la presencia de rutas externas OSPF (`O E2`) hacia `192.168.100.0/24`.

## Verificación

- `show eigrp address-family ipv4 neighbors` en `R2` debe mostrar el proceso nombrado `CORP` (AS 100) y al vecino `10.6.12.1`.
- `show ip ospf neighbor` en `R2` debe mostrar a `10.6.3.1` en estado `FULL`.
- `show ip route` en `R1` debe mostrar `D EX 172.16.30.0/24` (AD 170) y en `R3` debe mostrar `O E2 192.168.100.0/24` (AD 110).
- `ping 172.16.30.1 source 192.168.100.1` desde `R1` debe ser exitoso.

## Preguntas de repaso

1. **¿Qué ventaja estructural ofrece EIGRP Named Mode frente al modo clásico (`router eigrp <asn>`)?**
   *Agrupa la configuración de IPv4 e IPv6 bajo una única instancia nombrada con submodos jerárquicos (`af-interface` y `topology base`), eliminando comandos globales dispersos y utilizando métricas de 64 bits (*Wide Metrics*).*
2. **¿Por qué es obligatorio especificar una métrica semilla (*seed metric*) al redistribuir OSPF dentro de EIGRP?**
   *Porque la métrica por defecto al redistribuir hacia EIGRP es infinito (inalcanzable); sin valores explícitos de ancho de banda, retardo, confiabilidad, carga y MTU, las rutas no se anuncian.*
3. **¿Por qué es necesario añadir la palabra clave `subnets` al redistribuir en OSPF (`redistribute eigrp 100 subnets`)?**
   *Sin `subnets`, OSPF en Cisco IOS solo redistribuye redes con clase (*classful*, /8, /16, /24) e ignora cualquier subred VLSM o superred.*
4. **¿Qué problema resuelve el etiquetado con `route-map` (`tag`) cuando hay múltiples ASBR realizando redistribución mutua?**
   *Evita el enrutamiento subóptimo y los bucles de realimentación al impedir que rutas aprendidas de un dominio (p. ej. OSPF, AD 110) vuelvan a inyectarse en él desde EIGRP externo (AD 170).*
