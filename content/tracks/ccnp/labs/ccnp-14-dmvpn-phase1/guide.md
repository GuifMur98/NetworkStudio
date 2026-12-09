# DMVPN con mGRE y protocolo NHRP

## Objetivos
- Desplegar una topología DMVPN Hub-and-Spoke utilizando interfaces Multipoint GRE (`tunnel mode gre multipoint`).
- Configurar el servidor Next Hop Server (NHS) en el Hub (`R2`) con mapeo multicast dinámico para soportar protocolos de enrutamiento.
- Configurar los Spokes (`R1` y `R3`) para registrar dinámicamente sus direcciones NBMA y overlay mediante NHRP.
- Verificar la tabla de sesiones DMVPN y los mapeos NHRP activos en el Hub.

## Topología
```text
          +-------+
          |  R2   | (Hub / NHS)
          |vios-l3|
          +-------+
         /         \
   mGRE /           \ mGRE
+-------+           +-------+
|  R1   |           |  R3   |
|(Spoke)|           |(Spoke)|
+-------+           +-------+
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Rol DMVPN |
| :--- | :--- | :--- | :--- |
| R2 | Tunnel0 | `10.99.99.1/24` | Hub / Next Hop Server (NHS) |
| R2 | Gi0/0 / Lo0 | `10.14.2.1/30` | Interfaz NBMA / Loopback Hub |
| R1 | Tunnel0 | `10.99.99.11/24` | Spoke 1 |
| R1 | Gi0/0 / Lo0 | `10.14.1.1/30` | Interfaz NBMA / Loopback Spoke 1 |
| R3 | Tunnel0 | `10.99.99.13/24` | Spoke 2 |
| R3 | Gi0/0 / Lo0 | `10.14.3.1/30` | Interfaz NBMA / Loopback Spoke 2 |

## Tareas
1. Configura las interfaces físicas NBMA y Loopback en `R1`, `R2` y `R3` garantizando alcanzabilidad IP underlay hacia `R2`.
2. En el Hub (`R2`), crea `Tunnel0` en modo `gre multipoint` con IP `10.99.99.1/24`, `ip nhrp network-id 99` e `ip nhrp map multicast dynamic`.
3. En los Spokes (`R1` y `R3`), configura `Tunnel0` con `ip nhrp network-id 99`, el mapeo estático hacia la IP overlay y NBMA del Hub, y `ip nhrp nhs 10.99.99.1`.
4. Habilita un protocolo de enrutamiento o valida conectividad overlay entre los Spokes a través del Hub.

## Verificación
- Ejecuta `show dmvpn` en `R2` para confirmar la sesión `Tunnel0` activa con los Spokes registrados en estado `UP`.
- Ejecuta `show ip nhrp` en `R2` para validar los mapeos dinámicos (`dynamic`) recibidos de `R1` y `R3` con sus respectivas IPs NBMA.

## Preguntas de repaso
1. **¿Qué función cumple `ip nhrp map multicast dynamic` en el Hub?**  
   Permite que el Hub aprenda dinámicamente las direcciones NBMA de los Spokes que se registran vía NHRP para replicarles paquetes multicast/broadcast (como Hellos de OSPF o EIGRP).
2. **¿En qué se diferencia DMVPN Fase 1 de Fase 2 y Fase 3?**  
   En Fase 1 los Spokes usan túneles punto a punto hacia el Hub y todo el tráfico pasa por él; en Fase 2 los Spokes usan mGRE para túneles directos Spoke-to-Spoke; y Fase 3 añade `nhrp redirect`/`nhrp shortcut` para optimizar el plano de control.
3. **¿Por qué todos los routers del dominio DMVPN deben compartir el mismo `ip nhrp network-id`?**  
   Es un identificador local significativo por interfaz que agrupa las instancias NHRP y valida que los paquetes de registro pertenecen al mismo dominio lógico de túnel.
