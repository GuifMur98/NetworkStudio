# OSPFv3 Address-Family Dual-Stack (IPv4 + IPv6)

## Objetivos

- Habilitar el plano de control unificado de **OSPFv3 Address-Families** (RFC 5838) para transportar simultáneamente prefijos IPv4 e IPv6 bajo un único proceso.
- Configurar `ipv6 unicast-routing` y las direcciones dual-stack (IPv4 + IPv6 Global Unicast) en interfaces físicas y Loopbacks.
- Vincular las interfaces a las familias de direcciones `ipv4` e `ipv6` de `Area 0` directamente desde el modo de interfaz.
- Verificar adyacencias, tablas de vecinos y rutas instaladas de forma independiente para cada familia de direcciones.

## Topología

```text
               [ R2 (OSPFv3 AF) ]
                Gi0/0        Gi0/1
               /                  \
         Gi0/0                      Gi0/0
[ R1 (OSPFv3 AF) ] -------------- [ R3 (OSPFv3 AF) ]
                    Gi0/1    Gi0/1
```

- **R1 (`vios-l3`)**: Router dual-stack en `Area 0`. Conectado a `R2` (`Gi0/0`) y `R3` (`Gi0/1`).
- **R2 (`vios-l3`)**: Router dual-stack en `Area 0`. Conectado a `R1` (`Gi0/0`) y `R3` (`Gi0/1`).
- **R3 (`vios-l3`)**: Router dual-stack en `Area 0`. Conectado a `R2` (`Gi0/0`) y `R1` (`Gi0/1`).

## Direccionamiento

| Dispositivo | Interfaz | Dirección IPv4 | Dirección IPv6 |
|---|---|---|---|
| R1 | Lo0 | 10.5.1.1/30 | 2001:db8:5::1/128 |
| R1 | Gi0/0 | 10.5.12.1/30 | 2001:db8:5:12::1/64 |
| R1 | Gi0/1 | 10.5.13.1/30 | 2001:db8:5:13::1/64 |
| R2 | Lo0 | 10.5.2.1/30 | 2001:db8:5::2/128 |
| R2 | Gi0/0 | 10.5.12.2/30 | 2001:db8:5:12::2/64 |
| R2 | Gi0/1 | 10.5.23.1/30 | 2001:db8:5:23::1/64 |
| R3 | Lo0 | 10.5.3.1/30 | 2001:db8:5::3/128 |
| R3 | Gi0/0 | 10.5.23.2/30 | 2001:db8:5:23::2/64 |
| R3 | Gi0/1 | 10.5.13.2/30 | 2001:db8:5:13::2/64 |

## Tareas

1. **Configuración IPv4/IPv6 dual-stack en interfaces y Loopbacks**:
   - Activa globalmente `ipv6 unicast-routing` en `R1`, `R2` y `R3`.
   - Configura las direcciones IPv4 e IPv6 en `Loopback0`, `Gi0/0` y `Gi0/1` de los tres routers según la tabla de direccionamiento (y establece `ospfv3 network point-to-point` si deseas adyacencias sin elección DR/BDR en los enlaces punto a punto o preserva `/30` en `Lo0`).

2. **Activación de OSPFv3 Address-Family para IPv4 e IPv6**:
   - Crea el proceso `router ospfv3 1` en cada router con un `router-id` único de 32 bits (`10.5.1.1`, `10.5.2.1`, `10.5.3.1`).
   - Declara explícitamente las secciones `address-family ipv4 unicast` y `address-family ipv6 unicast` dentro del proceso `ospfv3 1`.
   - En cada interfaz (`Lo0`, `Gi0/0`, `Gi0/1`), habilita ambas familias en `Area 0` mediante los comandos de interfaz `ospfv3 1 ipv4 area 0` y `ospfv3 1 ipv6 area 0`.

3. **Validación del plano de control y datos dual-stack**:
   - Verifica el proceso OSPFv3 y el estado `FULL` de las vecindades tanto para la familia IPv4 como para IPv6.
   - Comprueba la alcanzabilidad de extremo a extremo entre las `Loopback0` mediante `ping` IPv4 e IPv6.

## Verificación

- `show ospfv3` en `R1` debe mostrar `Routing Process "ospfv3 1"` con ambas familias de direcciones activas.
- `show ospfv3 neighbor` en `R1` debe listar a `10.5.2.1` y `10.5.3.1` en estado `FULL` para las instancias AF IPv4 e IPv6.
- `show ip route ospfv3` y `show ipv6 route ospf` en `R1` deben mostrar las `Loopback0` y enlaces de `R2` y `R3`.
- `ping 2001:db8:5::3 source 2001:db8:5::1` y `ping 10.5.3.1 source 10.5.1.1` desde `R1` deben completarse sin pérdida.

## Preguntas de repaso

1. **¿Qué dirección de origen utilizan los paquetes OSPFv3 cuando anuncian prefijos IPv4 dentro de `address-family ipv4 unicast`?**
   *Incluso en la familia IPv4, OSPFv3 encapsula sus paquetes de control sobre direcciones IPv6 Link-Local (`FE80::/10`) en cada enlace; por ello es obligatorio habilitar IPv6 en la interfaz.*
2. **¿Cómo diferencia OSPFv3 los paquetes de la familia IPv4 respecto a los de IPv6 en el mismo enlace físico?**
   *Mediante el campo `Instance ID` en la cabecera OSPFv3 (por defecto, la instancia 0 corresponde a IPv6 unicast y la instancia 64 corresponde a IPv4 unicast).*
3. **¿Por qué es imprescindible configurar manualmente un `router-id` de 32 bits si un router solo tuviera interfaces IPv6?**
   *Porque el Router-ID de OSPFv3 sigue siendo un identificador de 32 bits con formato IPv4; sin direcciones IPv4 activas, el proceso no puede arrancar sin un `router-id` explícito.*
4. **¿Qué ventaja operativa aporta `OSPFv3 Address-Families` frente a ejecutar `router ospf 1` y `ipv6 router ospf 1` por separado?**
   *Centraliza la administración bajo un único proceso, comparte temporizadores, autenticación IPsec y configuración por interfaz, reduciendo errores de inconsistencia entre IPv4 e IPv6.*
