---
title: "OSPFv2 de área única (Single-Area OSPF)"
order: 3
duration: 50
objectives:
  - "Comprender la operación del protocolo Link-State OSPFv2, algoritmo Dijkstra (SPF) y estados de adyacencia."
  - "Configurar OSPFv2 monoárea (Área 0 Backbone) mediante el comando network y directamente en interfaces."
  - "Analizar el proceso de elección de DR/BDR en redes multiacceso y calcular el costo métrico según el ancho de banda."
examTopics: ["3.4", "3.4.a", "3.4.b", "3.4.c"]
lab: "lab-11-ospf-area-unica"
quiz:
  - q: "¿Cuál es el criterio de desempate para elegir el Router ID (RID) en OSPF si no se configuró explícitamente con el comando 'router-id'?"
    options:
      - "La dirección IPv4 más alta entre las interfaces loopback activas."
      - "La dirección IPv4 más baja configurada en cualquier interfaz física."
      - "La dirección MAC más alta de la placa base."
      - "El número de serie del chasis del equipo."
    answer: 0
    explain: "El orden de selección del RID es: 1) Comando 'router-id' explícito, 2) La IP más alta de una interfaz loopback activa, 3) La IP más alta de una interfaz física activa."
  - q: "¿Cuáles son las direcciones IP multicast utilizadas por OSPFv2?"
    options:
      - "224.0.0.5 (All OSPF Routers) y 224.0.0.6 (All DR Routers)"
      - "224.0.0.9 y 224.0.0.10"
      - "224.0.0.1 y 224.0.0.2"
      - "239.255.255.250 y 224.0.1.1"
    answer: 0
    explain: "OSPFv2 utiliza 224.0.0.5 para comunicarse con todos los routers OSPF y 224.0.0.6 para que los routers DROther envíen LSUs hacia el DR y BDR."
  - q: "¿En qué estado de adyacencia OSPF los routers intercambian paquetes DBD (Database Description) para comparar sus bases de datos?"
    options:
      - "Exchange"
      - "Init"
      - "2-Way"
      - "Loading"
    answer: 0
    explain: "En el estado Exchange, los routers intercambian resúmenes DBD de sus LSDBs para determinar qué LSAs les hacen falta pedir en el estado Loading."
  - q: "¿Cuál es la fórmula predeterminada del costo OSPF en Cisco IOS?"
    options:
      - "Costo = Reference Bandwidth (100 Mbps) / Ancho de banda de la interfaz"
      - "Costo = Ancho de banda + Retardo de la interfaz"
      - "Costo = Conteo de saltos hacia el destino"
      - "Costo = Tasa de errores acumulada / MTU"
    answer: 0
    explain: "Por defecto, OSPF calcula el costo como 100,000,000 / ancho de banda en bps. Esto hace que tanto FastEthernet (100M) como GigabitEthernet (1G) tengan costo 1 a menos que se ajuste el auto-cost reference-bandwidth."
---

## Para qué sirve este tema

**OSPF (Open Shortest Path First)** es el protocolo de enrutamiento de estado de enlace (Link-State) estándar más extendido en el mundo corporativo. A diferencia de protocolos de vector distancia como RIP, en OSPF cada router crea un mapa topológico tridimensional completo de la red (**LSDB - Link-State Database**) y ejecuta de forma autónoma el **algoritmo de Dijkstra (Shortest Path First - SPF)** para calcular el camino de menor costo hacia cada red de destino.

## Conceptos Fundamentales de OSPFv2

```text
[ Paquete Hello ] ---> Descubre vecinos y verifica parámetros (Hello/Dead timers, Área, Máscara, MTU, Autenticación)
[ Estado 2-Way ]  ---> Vecindad establecida. En redes multiacceso, se eligen DR y BDR.
[ ExStart / Exchange ] ---> Determinación de Master/Slave e intercambio de paquetes DBD (Database Description).
[ Loading ]       ---> Solicitud de información detallada (LSR - Link State Request / LSU - Link State Update).
[ Full ]          ---> Adyacencia completa. Las bases de datos LSDB están sincronizadas al 100%.
```

### Estados de Vecindad OSPF:
1. **Down**: Ningún paquete Hello recibido del vecino.
2. **Init**: Paquete Hello recibido, pero el Router ID local no figura en la lista de vecinos vistos.
3. **2-Way**: Comunicación bidireccional confirmada (el RID local está en el Hello del vecino). Aquí se elige DR y BDR si el medio es multiacceso (Ethernet).
4. **ExStart**: Deciden qué router será Maestro y cuál Esclavo para coordinar la secuencia de DBDs.
5. **Exchange**: Los routers intercambian DBDs con resúmenes de sus enlaces.
6. **Loading**: Los routers envían **LSR (Link-State Request)** pidiendo los detalles de los enlaces faltantes y reciben **LSU (Link-State Update)** con los LSAs correspondientes.
7. **Full**: Adyacencia plenamente establecida. Las bases de datos LSDB son idénticas en toda el área.

## El Router ID (RID)

El RID es un identificador único de 32 bits con formato de dirección IP que identifica al router dentro del dominio de enrutamiento OSPF.

```cisco
! Configuración explícita recomendada (Buena práctica):
Router(config)# router ospf 1
Router(config-router)# router-id 1.1.1.1
```

Si no se configura manualmente:
1. Toma la dirección IPv4 más alta configurada en una interfaz `loopback` activa.
2. Si no hay loopbacks, toma la dirección IPv4 más alta entre todas sus interfaces físicas activas (`up/up`).

## Elección de DR (Designated Router) y BDR (Backup Designated Router)

En redes Ethernet (Broadcast Multiaccess), si cada router formara una adyacencia `Full` con todos los demás, el número de adyacencias crecería exponencialmente según la fórmula $N(N-1)/2$. Con 10 routers habría 45 adyacencias, generando tormentas de tráfico de control.

Para optimizar esto, se eligen un **DR** y un **BDR**:
- Todos los routers normales (**DROther**) solo establecen adyacencia `Full` con el DR y el BDR.
- Entre dos routers DROther el estado se queda permanentemente en **`2-Way/DROTHER`**, lo cual es **completamente normal**.
- **Criterio de Elección**:
  1. La **prioridad OSPF** más alta en la interfaz (`ip ospf priority <0-255>`, por defecto 1). Si la prioridad es 0, el router nunca será DR ni BDR.
  2. En caso de empate de prioridad, gana el **Router ID más alto**.
  3. La elección no es apropiativa (*non-preemptive*): si se agrega un nuevo router con mayor RID o prioridad, no derrocará al DR actual hasta que este se reinicie o caiga el proceso OSPF.

```text
[ DROther 1 ] [ DROther 2 ] ---> Envían LSUs a 224.0.0.6 ---> [ DR ] y [ BDR ]
[ DROther 3 ] /                                    |
                                              Reenvía LSUs a todos a 224.0.0.5
```

## Configuración de OSPFv2 de Área Única

### Método Moderno (Recomendado - directamente bajo la interfaz):
```cisco
Router(config)# router ospf 10
Router(config-router)# router-id 1.1.1.1
Router(config-router)# auto-cost reference-bandwidth 1000
Router(config-router)# passive-interface GigabitEthernet0/0/0

Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ip ospf 10 area 0
```

### Interfaces Pasivas (`passive-interface`):
Una interfaz pasiva incluye la subred de dicha interfaz en las publicaciones LSA de OSPF, pero **no transmite ni recibe paquetes Hello OSPF por ese puerto**. Debe configurarse en todas las interfaces LAN donde solo hay PCs o servidores conectados, evitando riesgos de seguridad y consumo innecesario de CPU.

## Ajuste del Ancho de Banda de Referencia (Reference Bandwidth)

La fórmula de métrica de Cisco es `Costo = Reference-BW / Interface-BW`. El valor por defecto de `Reference-BW` es **100 Mbps** ($10^8$ bps), lo que provoca que todos los enlaces de 100 Mbps o superiores reciban el mismo costo mínimo de `1`.

| Tipo de enlace | Ancho de banda real | Costo con Ref-BW 100M (defecto) | Costo con Ref-BW 10000M (10G) |
| :--- | :--- | :--- | :--- |
| Serial T1 | 1.544 Mbps | 64 | 6476 |
| Ethernet / FastEthernet | 100 Mbps | **1** | 100 |
| GigabitEthernet | 1000 Mbps (1 Gbps) | **1** (indistinguible de 100M) | **10** |
| TenGigabitEthernet | 10000 Mbps (10 Gbps) | **1** (indistinguible de 100M) | **1** |

Para corregir esta limitación en redes Gigabit y 10G modernas, se ajusta el ancho de banda de referencia de manera uniforme en todos los routers del dominio OSPF:
```cisco
Router(config-router)# auto-cost reference-bandwidth 10000
% NOTE: This command should be used on all routers in the OSPF domain!
```

## Comandos de Verificación Clave

```cisco
Router# show ip ospf neighbor

Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   FULL/DR         00:00:34    10.0.12.2       GigabitEthernet0/0/1
3.3.3.3           0   FULL/DROTHER    00:00:31    10.0.12.3       GigabitEthernet0/0/1

Router# show ip ospf interface brief
Router# show ip ospf interface GigabitEthernet0/0/1
Router# show ip route ospf
Router# show ip ospf database
```

## Errores comunes

- **Timers Hello y Dead discordantes**: Si los temporizadores no coinciden en ambos extremos (por defecto Hello 10s, Dead 40s en Ethernet), los routers nunca alcanzarán el estado `2-Way`.
- **Área incorrecta o máscara discordante**: Si un extremo está en Área 0 y el otro en Área 1, o si las máscaras de red no coinciden en un medio broadcast, la adyacencia fallará.
- **MTU mismatch**: Si el MTU de las interfaces difiere en ambos lados del enlace, la adyacencia se quedará atascada en el estado **`ExStart/Exchange`**.

## Checklist antes de avanzar

- [ ] Comprendo los 7 estados de adyacencia de OSPF.
- [ ] Sé cómo se calcula el RID y cómo forzarlo manualmente.
- [ ] Entiendo el rol del DR/BDR y por qué el estado `2-Way/DROTHER` entre dos DROthers es correcto.
- [ ] Conozco las direcciones multicast 224.0.0.5 y 224.0.0.6.
- [ ] Sé para qué sirve el comando `passive-interface` y `auto-cost reference-bandwidth`.
