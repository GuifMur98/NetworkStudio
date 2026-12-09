---
title: "Metodología Sistemática de Troubleshooting de Ruteo IP, OSPF y FHRP"
order: 10
duration: 50
objectives:
  - "Diagnosticar fallos de adyacencia OSPF provocados por MTU desigual, timers, passive-interface o áreas distintas."
  - "Identificar conflictos de Distancia Administrativa (AD), máscaras más específicas (LPM) y enrutamiento asimétrico."
  - "Auditar estados Active/Standby en HSRP/VRRP y verificación de rutas flotantes."
examTopics: ["3.2", "3.4", "3.5", "1.11"]
lab: "lab-39-ospf-auth-md5-tuning"
quiz:
  - q: "En 'show ip ospf neighbor', un vecino permanece atascado en estado EXSTART/EXCHANGE. ¿Cuál es la causa más probable?"
    options:
      - "Desajuste de MTU IP entre ambas interfaces vecinas"
      - "Diferencia en el número de proceso OSPF local"
      - "Uso de distintas velocidades administrativas (bandwidth)"
      - "Falta de no shutdown en una interfaz Loopback"
    answer: 0
    explain: "Durante EXSTART se negocia la secuencia DBD incluyendo la MTU; si difieren, ambos routers retransmiten DBD indefinidamente sin llegar a FULL."
  - q: "Dos routers OSPF están en estado 2-WAY entre sí en un segmento Ethernet multiacceso. ¿Es esto necesariamente un error?"
    options:
      - "No, es normal entre dos routers DROTHER en una misma LAN (forman adyacencia FULL solo con DR y BDR)"
      - "Sí, indica siempre fallo de autenticación MD5"
      - "Sí, indica diferente subnet mask"
      - "Sí, significa que ambos están en área stub"
    answer: 0
    explain: "En redes multiacceso solo DR y BDR alcanzan estado FULL con todos; los DROTHER permanecen en 2-WAY entre sí por diseño."
  - q: "Un router conoce 10.20.0.0/24 vía OSPF (AD 110) y 10.20.0.0/16 vía ruta estática (AD 1). ¿Qué ruta elegirá hacia 10.20.0.50?"
    options:
      - "La ruta OSPF 10.20.0.0/24 por Longest Prefix Match (máscara /24 gana antes de comparar AD)"
      - "La ruta estática /16 por menor Distancia Administrativa"
      - "Balanceará carga 50/50 entre ambas"
      - "Descartará el paquete por conflicto"
    answer: 0
    explain: "El reenvío evalúa primero la máscara más larga (Longest Prefix Match); la AD solo desempata rutas con exactamente el mismo prefijo y longitud."
  - q: "¿Qué comando OSPF ajusta globalmente el cálculo de costo para diferenciar enlaces de 1 Gbps y 10 Gbps sin saturarse en costo=1?"
    options:
      - "auto-cost reference-bandwidth 10000"
      - "ip ospf priority 255"
      - "timers throttle spf"
      - "default-information originate"
    answer: 0
    explain: "Con referencia por defecto de 100 Mbps, FastEthernet, Gigabit y 10GbE obtienen costo 1; elevar reference-bandwidth a 10000 o 100000 diferencia enlaces modernos."
---
## Para qué sirve este tema

Configurar un laboratorio desde cero es solo la mitad del trabajo profesional: la verdadera prueba en un NOC y en los exámenes prácticos consiste en **aislar fallas silenciosas** cuando la topología está operando y un único parámetro discordante rompe la convergencia. Aplicar una metodología ordenada evita cambios a ciegas y reduce drásticamente el tiempo medio de reparación (**MTTR**).

## 1. Flujo Metodológico de Diagnóstico en Capa 3

Ante una pérdida de conectividad IP entre dos subredes, inspecciona siempre de abajo hacia arriba:

1. **Capa 1 y 2 (`show ip interface brief`):** Confirmar que ambas interfaces estén en estado `up/up` (sin errores de cable, VLAN faltante o `shutdown`).
2. **Direccionamiento y máscara:** Validar que ambos extremos de un enlace compartan la misma subred y máscara.
3. **Resolución ARP / Neighbor Discovery:** Comprobar `show ip arp` para verificar que existe mapeo IP-a-MAC hacia el siguiente salto.
4. **Tabla de enrutamiento y camino (`show ip route`, `traceroute`):** Verificar que tanto la ruta de ida como la de retorno existen (el enrutamiento asimétrico o la falta de ruta de vuelta provoca timeouts en `ping` aunque el paquete llegue al destino).

## 2. Matriz de Causas de Fallo en Adyacencia OSPFv2

Para que dos routers formen adyacencia `FULL` en OSPF deben coincidir **5 parámetros obligatorios**: **Area ID**, **Timers Hello/Dead**, **Máscara de subred** (en redes multiacceso), **MTU IP** y **Autenticación** (clave y tipo MD5/SHA), además de tener **Router IDs únicos**. Si `show ip ospf neighbor` no muestra `FULL`, revisa esta tabla:

| Síntoma / Estado | Causa Más Frecuente | Comando de Verificación |
| :--- | :--- | :--- |
| Sin salida (vacío) | `passive-interface` activa o falta `network` / OSPF en interfaz | `show ip ospf interface brief` |
| `INIT` permanente | ACL o firewall filtrando multicast `224.0.0.5` en un sentido | `show access-lists` |
| `EXSTART / EXCHANGE` | MTU desigual en los dos extremos del enlace (o RID duplicado) | `show interfaces Gi0/0 \| inc MTU` |
| `2-WAY` entre todos | Todas las interfaces con `ip ospf priority 0` (sin DR), o comportamiento normal entre dos `DROTHER` | `show ip ospf interface Gi0/0` |
| No aparece vecino y syslog marca error | Hello/Dead timers, Área, Máscara o Autenticación distinta | `show ip ospf interface` + `show logging` |

```cisco
R1# show ip ospf neighbor

Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   EXSTART/DR      00:00:36    10.0.12.2       GigabitEthernet0/0
3.3.3.3           1   2WAY/DROTHER    00:00:32    10.0.12.3       GigabitEthernet0/0

R1# show ip ospf interface GigabitEthernet0/0
R1# debug ip ospf adj
! Desactivar siempre al finalizar la captura:
R1# undebug all
```
En la salida anterior, el vecino `3.3.3.3` en estado `2WAY/DROTHER` es normal si existe un DR/BDR en el segmento Ethernet, mientras que `2.2.2.2` atascado en `EXSTART/DR` delata un desajuste de **MTU** (por ejemplo, `1500` vs `1400` bytes o `ip mtu` modificado en un túnel).

## 3. Precedencia de Ruteo: Longest Prefix Match vs AD vs Métrica

El router evalúa qué ruta usar siguiendo este orden estricto de decisión al reenviar paquetes:

1. **Longest Prefix Match (LPM):** Gana siempre la ruta con mayor longitud de máscara (`/32` > `/30` > `/24` > `/16` > `0.0.0.0/0`), sin importar qué protocolo o Distancia Administrativa la instaló.
2. **Distancia Administrativa (AD):** Solo compara protocolos distintos cuando compiten por **exactamente el mismo prefijo y longitud de máscara** (Conectada=0, Estática=1, eBGP=20, EIGRP=90, OSPF=110, iBGP=200).
3. **Métrica:** Desempata únicamente entre rutas aprendidas por el mismo protocolo y para el mismo prefijo exacto.

Por ejemplo, si hacia `10.20.0.50` la RIB contiene `10.20.0.0/16` vía ruta estática (`AD 1`) y `10.20.0.0/24` vía OSPF (`AD 110`), el router elegirá la ruta OSPF `/24` porque `24` bits coinciden con mayor especificidad que `16`.

## 4. Verificación Rápida de HSRP y Rutas Flotantes

Cuando falla la conmutación de primer salto o una ruta de respaldo, comprueba en paralelo la visibilidad L2 entre routers FHRP (que el enlace trunk permita la VLAN para mensajes multicast `224.0.0.2`/`224.0.0.102`), el estado de `preempt` y los contadores de `track`:

```cisco
R1# show standby brief
                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Gi0/1       10   110 P Active  local           192.168.10.3    192.168.10.1

R1# show ip route | include ^S|^O|^D
R1# show track brief
R1# traceroute 10.99.99.1 source Loopback0
```

## Errores comunes

- **Comparar Distancia Administrativa entre prefijos de distinta longitud**: Suponer que una ruta estática `/16` (`AD 1`) vencerá a una ruta OSPF `/24` (`AD 110`); LPM siempre gana antes que la AD.
- **Dejar `auto-cost reference-bandwidth` en 100 Mbps en topologías mixtas**: Ocasiona que enlaces Gigabit y 10GbE tengan costo `1`, generando rutas subóptimas sin aprovechar enlaces de mayor capacidad.
- **Olvidar configurar exactamente el mismo `reference-bandwidth` en todos los routers**: Provoca cálculos asimétricos de costo entre ida y vuelta en el dominio OSPF.
- **Ignorar `ip mtu` al usar túneles GRE/IPsec**: Deja la adyacencia OSPF atascada indefinidamente en `EXSTART/EXCHANGE`.

## Checklist antes de avanzar

- [ ] Enumerar los 5 parámetros obligatorios para adyacencia OSPF (Hello/Dead, Área, Subnet, MTU, Auth).
- [ ] Diagnosticar un vecino en `EXSTART` frente a un `2-WAY/DROTHER` normal.
- [ ] Aplicar Longest Prefix Match antes que Distancia Administrativa al leer `show ip route`.
- [ ] Auditar estados HSRP (`Active`/`Standby`/`P`) y rutas estáticas flotantes tras un fallo simulado.
