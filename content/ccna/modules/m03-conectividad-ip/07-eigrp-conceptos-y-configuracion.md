---
title: "EIGRP: Algoritmo DUAL, métrica compuesta y balanceo de carga"
order: 7
duration: 50
objectives:
  - "Comprender la arquitectura de EIGRP (Enhanced Interior Gateway Routing Protocol) y el algoritmo DUAL (Diffusing Update Algorithm)."
  - "Calcular la métrica compuesta clásica de EIGRP utilizando los factores K de ancho de banda y retardo acumulado."
  - "Dominar la Condición de Factibilidad (FC), identificando Sucesor, Sucesor Factible (FS), Distancia Factible (FD) y Distancia Notificada (RD/AD)."
  - "Configurar EIGRP clásico y Named Mode en Cisco IOS, implementando balanceo de carga desigual con variance y sumarización de rutas."
examTopics: ["3.3", "3.4", "3.4.d"]
lab: "lab-27-eigrp-enrutamiento-avanzado"
quiz:
  - q: "¿Cuál es la Condición de Factibilidad (Feasibility Condition - FC) que un router vecino debe cumplir para convertirse en un Sucesor Factible (Feasible Successor) hacia un destino en EIGRP?"
    options:
      - "La Distancia Reportada (RD o AD) del vecino debe ser estrictamente menor que la Distancia Factible (FD) actual del router local."
      - "La Distancia Factible (FD) del vecino debe ser exactamente igual a la Distancia Factible del router local."
      - "El ancho de banda de la interfaz del vecino debe ser mayor a 1 Gbps."
      - "El vecino debe tener un número de Autonomous System (AS) inferior al del router local."
    answer: 0
    explain: "La condición fundamental para garantizar una ruta libre de bucles en EIGRP sin consultar a otros routers es que la Distancia Reportada (RD) del vecino sea estrictamente menor que la Distancia Factible (FD) de la ruta actual (RD < FD)."
  - q: "Por defecto en Cisco IOS, ¿qué valores K están habilitados (valor 1) para el cálculo de la métrica clásica de EIGRP?"
    options:
      - "K1 (Ancho de banda) y K3 (Retardo)"
      - "K1 (Ancho de banda) y K2 (Carga)"
      - "K3 (Retardo) y K4 (Confiabilidad)"
      - "K1 (Ancho de banda), K2 (Carga) y K5 (MTU)"
    answer: 0
    explain: "Por defecto, K1=1 y K3=1, mientras que K2=0, K4=0 y K5=0. Por ello, la fórmula clásica simplificada de EIGRP considera únicamente el ancho de banda mínimo y la sumatoria de retardos a lo largo del camino."
  - q: "¿Qué comando se utiliza en el submodo de configuración de EIGRP para permitir balanceo de tráfico entre caminos con métricas de costo desigual (Unequal-Cost Load Balancing)?"
    options:
      - "variance <multiplicador>"
      - "maximum-paths <número>"
      - "traffic-share balanced"
      - "load-balance unequal"
    answer: 0
    explain: "El comando 'variance <n>' permite instalar rutas que sean Sucesores Factibles cuya métrica total sea menor o igual a 'n' veces la Distancia Factible de la mejor ruta (FD)."
  - q: "¿Cuál es la dirección IP multicast utilizada por EIGRP para IPv4 en sus paquetes Hello y actualizaciones?"
    options:
      - "224.0.0.10"
      - "224.0.0.5"
      - "224.0.0.9"
      - "224.0.0.2"
    answer: 0
    explain: "EIGRP utiliza la dirección multicast 224.0.0.10 para IPv4 (y FF02::A para IPv6) mediante el protocolo de transporte propietario RTP (Reliable Transport Protocol, protocolo IP número 88)."
---

## Para qué sirve este tema

**EIGRP (Enhanced Interior Gateway Routing Protocol)** es un protocolo de enrutamiento dinámico avanzado originalmente desarrollado por Cisco como evolución de IGRP, y liberado como estándar informativo en el **RFC 7868**. EIGRP combina la simplicidad de configuración y la velocidad de los protocolos de vector distancia con la rapidez de convergencia sin bucles de los protocolos de estado de enlace gracias al **algoritmo DUAL (Diffusing Update Algorithm)**.

En redes empresariales y de campus, EIGRP destaca por:
1. **Convergencia subsegundo:** Gracias a la existencia de rutas de respaldo precalculadas (**Feasible Successors**).
2. **Uso mínimo de ancho de banda:** No envía actualizaciones periódicas completas; solo envía actualizaciones parciales y acotadas (bounded updates) cuando ocurre un cambio topológico.
3. **Soporte de balanceo de carga desigual (Unequal-Cost Load Balancing):** Es el único protocolo IGP capaz de distribuir tráfico proporcionalmente a través de enlaces de diferente velocidad usando el parámetro `variance`.

---

## 1. Tabla de Protocolo y Máquina de Estados DUAL

EIGRP mantiene tres tablas independientes en memoria:

```text
+-----------------------+     Paquetes Hello      +-----------------------+
|  Tabla de Vecinos     | <=====================> |  Routers Adyacentes   |
| (Neighbor Table)      |                         | (Mismo AS y K-Values) |
+-----------------------+                         +-----------------------+
           |
           v Actualizaciones parciales confiables (RTP)
+-----------------------+     Algoritmo DUAL      +-----------------------+
|  Tabla de Topología   | ----------------------> |  Tabla de Enrutamiento|
|  (Topology Table)     |  Calcula Successor      |         (RIB)         |
| Todos los caminos/RDs |  y Feasible Successors  |  Mejores rutas hacia  |
+-----------------------+                         |  la CPU de switching  |
                                                  +-----------------------+
```

### Conceptos Clave de DUAL:
- **Sucesor (Successor):** El router vecino que ofrece el camino de menor costo hacia la red destino. Esta ruta se instala en la tabla de enrutamiento (RIB).
- **Distancia Factible (Feasible Distance - FD):** La métrica total calculada desde el router local hasta la red de destino a través del Sucesor.
- **Distancia Reportada / Notificada (Reported Distance / Advertised Distance - RD / AD):** La métrica total que el router vecino calcula para llegar a ese mismo destino (su propia distancia hacia el destino).
- **Sucesor Factible (Feasible Successor - FS):** Un router vecino que cumple estrictamente la **Condición de Factibilidad (FC)**:
  $$\text{RD} < \text{FD}_{\text{actual}}$$
  Si la ruta del Sucesor falla, el Feasible Successor se promueve instantáneamente a Sucesor **sin necesidad de consultar a otros routers (sin reconvergencia)**.
- **Estados de una Ruta en la Tabla de Topología:**
  - **Pasivo (P - Passive):** Estado óptimo y estable. La ruta está operativa y DUAL no está recalculando nada.
  - **Activo (A - Active):** El Sucesor falló, no había un Sucesor Factible disponible, y el router ha entrado en difusión enviando paquetes **Query** a todos sus vecinos para encontrar una ruta alternativa.

---

## 2. Cálculo de la Métrica Clásica de EIGRP

Por defecto ($K_1=1$, $K_2=0$, $K_3=1$, $K_4=0$, $K_5=0$):

$$\text{Métrica} = 256 \times \left( \frac{10^7}{\text{Bandwidth}_{\min}\ (\text{kbps})} + \sum \frac{\text{Delay}\ (\mu\text{s})}{10} \right)$$

- $\text{Bandwidth}_{\min}$: Es el ancho de banda del enlace más lento a lo largo de todo el camino (en kbps).
- $\sum \text{Delay}$: Es la sumatoria de todos los retardos de salida de las interfaces que componen el camino (en decenas de microsegundos).
- Factor de escala: Se multiplica por $256$ para convertir la métrica de 24 bits original de IGRP a los 32 bits de EIGRP.

> **Importante:** Todos los routers vecinos deben tener configurados exactamente los mismos valores K (`metric weights`) y el mismo número de Sistema Autónomo (AS); de lo contrario, la adyacencia de vecindad no se establecerá (**K-value mismatch**).

---

## 3. Balanceo de Carga con Costo Desigual (Unequal-Cost Load Balancing)

La mayoría de los protocolos de enrutamiento (como OSPF) solo realizan balanceo de carga cuando los caminos tienen exactamente el mismo costo (ECMP). EIGRP permite aprovechar enlaces secundarios de menor capacidad o mayor retardo mediante el comando `variance`:

### Requisitos para que una ruta participe con `variance`:
1. El vecino **debe ser un Sucesor Factible (FS)** (debe cumplir $\text{RD} < \text{FD}$). Un vecino que no cumpla la FC jamás será instalado, sin importar el valor de variance, para evitar bucles de enrutamiento.
2. La métrica total del camino alternativo debe ser menor o igual al producto de `variance` por la FD actual:
   $$\text{Métrica}_{\text{alternativa}} \le \text{variance} \times \text{FD}_{\text{Sucesor}}$$

```text
Router R1 a Red LAN destino (FD = 20,000):
- Camino A (Sucesor): Métrica total = 20,000
- Camino B (FS con RD = 15,000 < 20,000): Métrica total = 35,000

Si configuramos 'variance 2':
Límite = 2 * 20,000 = 40,000.
Como 35,000 <= 40,000, ¡ambos caminos se instalan en la tabla de enrutamiento!
El tráfico se repartirá proporcionalmente a las métricas (relación aprox 35:20).
```

---

## 4. Configuración Práctica en Cisco IOS

### Modo Clásico (Classic EIGRP):
```cisco
! Habilitación del proceso EIGRP en el Autonomous System 100
R1(config)# router eigrp 100
 R1(config-router)# no auto-summary
 R1(config-router)# router-id 1.1.1.1
 
 ! Declaración de redes participantes con wildcard mask
 R1(config-router)# network 10.1.1.0 0.0.0.255
 R1(config-router)# network 172.16.12.0 0.0.0.3
 
 ! Deshabilitar el envío innecesario de Hellos en redes LAN
 R1(config-router)# passive-interface GigabitEthernet0/0
 
 ! Habilitar balanceo de carga desigual (multiplicador 2)
 R1(config-router)# variance 2
```

### Sumarización Manual de Rutas EIGRP:
A diferencia de OSPF (donde la sumarización solo se hace en ABRs/ASBRs), en EIGRP la sumarización se puede configurar en **cualquier interfaz de salida**:

```cisco
R1(config)# interface GigabitEthernet0/1
 R1(config-if)# ip summary-address eigrp 100 10.1.0.0 255.255.0.0
```

---

## 5. Comandos de Diagnóstico y Verificación

| Comando | Propósito |
| :--- | :--- |
| `show ip eigrp neighbors` | Muestra routers vecinos, interfaces, tiempo Hold y estado de adyacencia. |
| `show ip eigrp topology` | Muestra únicamente los Sucesores y Sucesores Factibles para cada red. |
| `show ip eigrp topology all-links` | Muestra **todos** los caminos reportados por los vecinos, incluyendo los que no cumplen la Condición de Factibilidad. |
| `show ip route eigrp` | Filtra la tabla de enrutamiento para mostrar solo rutas aprendidas por EIGRP (código `D` o `D EX` para externas). |
| `debug eigrp packets` | Inspección en tiempo real de paquetes Hello, Update, Query, Reply y ACK. |

## Errores comunes

- **Valores K o AS discordantes**: Distinto AS o diferentes `metric weights` impiden la adyacencia (`K-value mismatch`).
- **Confundir `RD <= FD` con la Condición de Factibilidad**: La condición exige estrictamente `RD < FD`; una igualdad (`RD = FD`) descarta al vecino como Sucesor Factible.
- **Dejar `auto-summary` activo en IOS pre-15.x**: Provoca sumarización automática classful y agujeros negros en redes discontiguas si falta `no auto-summary`.
- **Rutas en estado Stuck-in-Active (SIA)**: Si un vecino no responde un `Query` en 3 minutos, el router reinicia la adyacencia.

## Checklist antes de avanzar

- [ ] Diferencio Sucesor, Sucesor Factible (FS), FD y RD.
- [ ] Aplico `RD < FD` para identificar respaldos sin bucles.
- [ ] Comprendo `variance` para balanceo desigual sobre Sucesores Factibles.
- [ ] Verifico adyacencias y rutas con `show ip eigrp topology` y `show ip route eigrp`.
