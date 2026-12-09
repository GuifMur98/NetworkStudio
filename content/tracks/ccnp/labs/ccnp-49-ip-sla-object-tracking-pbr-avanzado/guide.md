# PBR Avanzado Condicionado por IP SLA y Boolean Object Tracking

## Objetivos
- Combina dos sondas IP SLA icmp-echo mediante tracking booleano OR dirigiendo tráfico vía route-map PBR verify-availability.
- Configurar, verificar y validar por CLI los resultados exigidos (Avanzado · ~40 min).
- Recursos recomendados en GNS3: **3 GB RAM (3x vios-l3)**.

## Topología
**EDGE-R1** (`vios-l3`), **ISP-A** (`vios-l3`), **ISP-B** (`vios-l3`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| EDGE-R1 | `Gi0/0 / Gi0/1` | `10.1.0.1/30 / 10.2.0.1/30` | — |
| ISP-A | `Gi0/0` | `10.1.0.2/30` | — |
| ISP-B | `Gi0/0` | `10.2.0.2/30` | — |

## Tareas
1. Configurar sondas IP SLA 10 y 20 midiendo 10.1.0.2 y 10.2.0.2 cada 5 segundos.
2. Crear track 10, track 20 y track 100 list boolean or.
3. Configurar route-map PBR-POLICY con 'set ip next-hop verify-availability 10.1.0.2 10 track 10'.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **EDGE-R1**: `show track brief` *(50 pts)*
- **EDGE-R1**: `show route-map PBR-POLICY` *(50 pts)*

## Preguntas de repaso
1. **¿Qué diferencia hay entre usar `set ip next-hop` estándar y `set ip next-hop verify-availability ... track` en PBR?**  
   El comando estándar envía el tráfico al next-hop siempre que tenga entrada ARP/conectada sin verificar conectividad real extremo a extremo; `verify-availability` con `track` consulta el estado de la sonda IP SLA y descarta automáticamente ese next-hop si el ISP remoto deja de responder.
2. **¿Cómo funciona un objeto `track 100 list boolean or`?**  
   Permanece en estado `Up` mientras al menos uno de los objetos hijos (`track 10` o `track 20`) esté `Up`, pasando a `Down` únicamente cuando ambos enlaces WAN fallan simultáneamente.
3. **¿En qué dirección se aplica un `route-map` de Policy-Based Routing (PBR) en una interfaz?**  
   Se aplica en sentido entrante (`ip policy route-map PBR-POLICY`) sobre la interfaz que recibe el tráfico de los clientes antes de que el router realice la búsqueda en la tabla de enrutamiento global.
