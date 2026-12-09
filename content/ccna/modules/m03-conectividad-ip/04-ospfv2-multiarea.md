---
title: "OSPFv2 multiárea y diseño jerárquico"
order: 4
duration: 45
objectives:
  - "Explicar los beneficios de dividir un dominio OSPF en múltiples áreas mediante el Backbone (Área 0)."
  - "Identificar los tipos de routers OSPF: Internal Router, ABR (Area Border Router) y ASBR (Autonomous System Boundary Router)."
  - "Reconocer los tipos de LSAs principales (LSA 1, 2, 3, 4 y 5) y las rutas inter-área (O IA) en la tabla de enrutamiento."
examTopics: ["3.4", "3.4.d"]
lab: "lab-12-ospf-multiarea"
quiz:
  - q: "¿Cuál es la función principal de un router ABR (Area Border Router) en OSPF?"
    options:
      - "Conectar una o más áreas estándar al área de Backbone (Área 0) y regenerar LSAs tipo 3 para cruzar entre áreas."
      - "Conectar el sistema autónomo OSPF con otros protocolos externos como BGP o EIGRP."
      - "Asignar direcciones IP dinámicas a los hosts de la LAN."
      - "Generar certificados digitales para cifrar las transmisiones."
    answer: 0
    explain: "Un ABR tiene interfaces en al menos dos áreas distintas, una de las cuales debe ser obligatoriamente el Área 0, y convierte los LSAs de router (Tipo 1) en LSAs de resumen de red (Tipo 3) para las demás áreas."
  - q: "¿Cómo se identifican en la tabla de enrutamiento las rutas aprendidas desde otra área OSPF?"
    options:
      - "O IA (OSPF Inter-Area)"
      - "O E1 / O E2"
      - "D EX"
      - "i L2"
    answer: 0
    explain: "Las rutas provenientes de otra área dentro del mismo dominio OSPF se marcan con el código 'O IA' (Inter-Area)."
  - q: "¿Qué tipo de LSA genera un router ASBR para inyectar rutas redistribuidas desde un origen externo hacia OSPF?"
    options:
      - "LSA Tipo 5 (AS External LSA)"
      - "LSA Tipo 1 (Router LSA)"
      - "LSA Tipo 2 (Network LSA)"
      - "LSA Tipo 3 (Summary LSA)"
    answer: 0
    explain: "Los LSAs Tipo 5 son generados exclusivamente por los ASBRs para difundir rutas externas redistribuidas hacia todas las áreas normales de OSPF."
  - q: "¿Cuál es la principal ventaja de implementar un diseño OSPF multiárea frente a un diseño de área única gigante?"
    options:
      - "Reduce el tamaño de la base de datos LSDB en cada router y aísla la recalculación del algoritmo SPF ante caídas de enlaces locales."
      - "Permite que los switches de capa 2 funcionen sin direcciones IP."
      - "Duplica el ancho de banda físico de los cables de fibra óptica."
      - "Elimina la necesidad de utilizar direcciones IP de gateway en los clientes."
    answer: 0
    explain: "Al segmentar en áreas, las caídas de enlaces dentro de un área no provocan el recálculo completo de SPF en los routers de las otras áreas, reduciendo drásticamente el consumo de memoria y CPU."
---

## Para qué sirve este tema

En redes empresariales de gran envergadura (con decenas o cientos de routers), un diseño OSPF de área única provoca que la base de datos topológica (**LSDB**) sea masiva. Cada vez que una interfaz fluctúa (*flapping*), todos los routers de la red se ven forzados a recalcular el algoritmo SPF completo. 

El diseño **OSPF multiárea** resuelve esto dividiendo la red jerárquicamente: el **Área 0 (Backbone)** actúa como el núcleo central de interconexión, y las áreas estándar conectadas a ella contienen únicamente la topología detallada de su propio segmento, aislando las fallas y permitiendo la sumarización de rutas en los bordes.

## Jerarquía de Áreas y Regla del Backbone

```text
       [ Área 1: Sucursal Norte ]
                                   +---> [ ABR 1 ]
                           |
               [ Área 0: Backbone Core ] <====== Todas las áreas deben conectarse aquí
                           |
                  +---> [ ABR 2 ]
                 /
       [ Área 2: Data Center ]
                                [ ASBR ] ----> Conexión Externa (Internet / BGP)
```

**Regla de oro de OSPF**: Toda área no-backbone (Área 1, Área 2, Área 100...) debe tener una conexión física o lógica directa con el **Área 0**. El tráfico inter-área siempre debe atravesar el Área 0 para prevenir bucles de enrutamiento.

## Roles de Routers en OSPF Multiárea

| Rol de Router | Acrónimo | Descripción |
|---|---|---|
| **Internal Router** | IR | Todas sus interfaces pertenecen a la misma área OSPF (ej. todas en Área 1). |
| **Backbone Router** | BR | Tiene al menos una interfaz activa en el **Área 0**. |
| **Area Border Router** | **ABR** | Tiene interfaces en el Área 0 y en una o más áreas estándar. Mantiene una LSDB separada para cada área a la que pertenece. |
| **Autonomous System Boundary Router** | **ASBR** | Router que redistribuye rutas provenientes de fuentes externas (otro protocolo como EIGRP, BGP o una ruta estática hacia Internet). |

## Tipos de LSAs Principales

| Tipo de LSA | Nombre en Cisco IOS | Generado por | Qué contiene |
|---|---|---|---|
| **LSA 1** | Router LSA | Todos los routers | Lista de enlaces locales, IPs y costos del propio router. No sale de su área de origen. |
| **LSA 2** | Network LSA | DR de la red multiacceso | Lista de todos los routers vecinos conectados al mismo segmento multiacceso Ethernet. No sale del área. |
| **LSA 3** | Summary LSA (Network) | **ABR** | Describe redes aprendidas en un área y las publica hacia las demás áreas (origen de rutas `O IA`). |
| **LSA 4** | Summary LSA (ASBR) | **ABR** | Informa a las otras áreas cómo llegar al router ASBR. |
| **LSA 5** | AS External LSA | **ASBR** | Describe rutas externas redistribuidas hacia OSPF (origen de rutas `O E1` y `O E2`). |

## Configuración de un Router ABR

En un router ABR (por ejemplo, con interfaz hacia el Core en Área 0 y otra hacia la LAN en Área 1):

```cisco
Router(config)# router ospf 1
Router(config-router)# router-id 2.2.2.2

Router(config)# interface GigabitEthernet0/0/0
Router(config-if)# ip address 10.0.0.1 255.255.255.252
Router(config-if)# ip ospf 1 area 0

Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ip address 192.168.10.1 255.255.255.0
Router(config-if)# ip ospf 1 area 1
```

### Sumarización de Rutas Inter-Área en el ABR
Para reducir drásticamente la cantidad de LSAs Tipo 3 inyectados en el Backbone:
```cisco
Router(config-router)# area 1 range 192.168.0.0 255.255.248.0
```

## Verificación de Rutas Inter-Área

```cisco
Router# show ip route ospf
O IA  192.168.20.0/24 [110/3] via 10.0.0.2, 01:12:00, GigabitEthernet0/0/0
O     192.168.10.0/24 [110/2] via 10.0.0.1, 01:15:33, GigabitEthernet0/0/1

Router# show ip ospf database
```

## Cálculo de Métrica (Cost), Tipos de Red y Elección DR/BDR

OSPF utiliza el **Costo** como métrica acumulativa: $\text{Cost} = \frac{\text{Reference Bandwidth}}{\text{Interface Bandwidth}}$. Como el ancho de banda de referencia predeterminado en Cisco IOS es **100 Mbps** (`10^8 bps`), cualquier enlace FastEthernet (100 Mbps), GigabitEthernet (1 Gbps), 10G o 100G obtiene **costo 1**, rompiendo la selección óptima de ruta. Es obligatorio elevarlo idénticamente en **todos** los routers:

```cisco
Router(config)# router ospf 1
Router(config-router)# auto-cost reference-bandwidth 10000   ! Escala para enlaces hasta 10 Gbps
```

### Tipos de Red OSPF y Elección DR/BDR
| Tipo de Red | Elección DR/BDR | Timers (Hello / Dead) | Uso Recomendado |
| :--- | :--- | :--- | :--- |
| **`Broadcast`** (Ethernet por defecto) | **Sí** (Prioridad 0–255; defecto `1`, luego Router-ID más alto) | `10 s` / `40 s` | Segmentos LAN multiacceso con 3+ routers |
| **`Point-to-Point`** | **No** (converge directo a `FULL` sin esperar *Wait Timer* de 40s) | `10 s` / `40 s` | Enlaces dedicados entre exactamente 2 routers (`ip ospf network point-to-point`) |

> **Nota sobre áreas especiales:** En sucursales conectadas por un único ABR, configurar el área como **`stub`** (`area 1 stub`) bloquea las LSAs Tipo 5 externas reemplazándolas por una ruta por defecto `0.0.0.0/0`, ahorrando memoria RAM y CPU en los routers de borde.

```cisco
Router# show ip ospf interface GigabitEthernet0/0/0
GigabitEthernet0/0/0 is up, line protocol is up
  Internet Address 10.0.0.1/30, Area 0, Attached via Interface Enable
  Process ID 1, Router ID 2.2.2.2, Network Type POINT_TO_POINT, Cost: 10
  Timer intervals configured, Hello 10, Dead 40, Wait 40, Retransmit 5
```

## Errores comunes

- **Desconectar un área del Área 0**: Si se configura el Área 2 conectada al Área 1 sin enlace al Área 0, OSPF no propagará las rutas entre ellas por defecto (a menos que se configure un túnel de emergencia denominado *Virtual-Link*).
- **Sumarizar en un router interno (Internal Router)**: La sumarización de rutas de red en OSPF solo puede realizarse en las fronteras: en los **ABRs** (mediante `area <x> range`) o en los **ASBRs** (mediante `summary-address`). Intentar sumarizar en un router interno no tiene ningún efecto.

## Checklist antes de avanzar

- [ ] Entiendo la función del Área 0 y por qué el diseño jerárquico aísla fallas.
- [ ] Reconozco qué es un router ABR y qué es un router ASBR.
- [ ] Sé qué son los LSAs 1, 2, 3 y 5 y cómo originan las rutas `O`, `O IA` y `O E2`.
- [ ] Sé configurar un ABR asignando distintas áreas en interfaces específicas.
