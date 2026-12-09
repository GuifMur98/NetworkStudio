# BFD (Bidirectional Forwarding Detection) para BGP/OSPF

## Objetivos
- Configurar temporizadores BFD agresivos (`interval 100 min_rx 100 multiplier 3`) sobre enlaces de núcleo para detección sub-segundo.
- Registrar protocolos de enrutamiento dinámico (`OSPF` y opcionalmente `BGP`) como clientes de BFD.
- Comprobar el levantamiento de sesiones BFD bidireccionales y el failover rápido sin esperar los temporizadores nativos de OSPF (40 s) o BGP (180 s).
- Validar el estado `Up` de los vecinos BFD y la actualización inmediata de la tabla de enrutamiento ante fallos.

## Topología
```text
          +-------+
          |  R2   |
          |vios-l3|
          +-------+
         /         \
 Gi0/0  /           \ Gi0/0
+-------+           +-------+
|  R1   |===========|  R3   |
|vios-l3|   Gi0/1   |vios-l3|
+-------+           +-------+
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Función |
| :--- | :--- | :--- | :--- |
| R1 | Gi0/0 / Lo0 | `10.32.1.1/30` | Enlace BFD hacia R2 / Loopback local |
| R2 | Gi0/0 / Lo0 | `10.32.2.1/30` | Par BFD y vecino OSPF/BGP |
| R3 | Gi0/0 / Lo0 | `10.32.3.1/30` | Ruta alternativa ante caída de enlace |

## Tareas
1. Configura el direccionamiento IP punto a punto y Loopbacks en `R1`, `R2` y `R3` formando un triángulo enrutado.
2. Configura `bfd interval 100 min_rx 100 multiplier 3` en las interfaces `Gi0/0` y `Gi0/1` de los tres routers.
3. Configura `router ospf 1` en `R1`, `R2` y `R3` en Área 0 e incluye `bfd all-interfaces` para vincular automáticamente todas las adyacencias OSPF a BFD.
4. Opcionalmente, configura vecinos iBGP/eBGP directamente conectados con `neighbor <ip> fall-over bfd`.
5. Verifica el estado de las sesiones BFD activas y simula un fallo para medir la convergencia sub-segundo.

## Verificación
- Ejecuta `show bfd neighbors` en `R1` y confirma que los vecinos aparecen en estado `Up` con `RH/RS` activo.
- Ejecuta `show bfd neighbors details` para verificar los intervalos negociados (`100 ms` x `3` = `300 ms`) y los protocolos cliente registrados (`OSPF`).

## Preguntas de repaso
1. **¿Por qué BFD escala mejor que bajar los Hello timers de OSPF o BGP a milisegundos?**  
   BFD es un protocolo ligero independiente de protocolo de enrutamiento que puede ejecutarse en plano de datos/hardware, evitando que la CPU procese complejos paquetes de actualización de OSPF/BGP cada pocos milisegundos.
2. **¿Qué significa `bfd interval 100 min_rx 100 multiplier 3`?**  
   El router solicita enviar paquetes de control cada 100 ms, acepta recibirlos mínimo cada 100 ms y declarará caído el enlace si se pierden 3 paquetes consecutivos (300 ms).
3. **¿En qué se diferencia BFD en modo `asynchronous` frente a `echo`?**  
   En modo asíncrono ambos extremos intercambian paquetes de control periódicos por UDP/3784; en modo `echo` (UDP/3785), un extremo envía paquetes que el vecino refleja directamente en capa de reenvío sin procesarlos en su CPU.
