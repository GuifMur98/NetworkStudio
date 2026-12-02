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

Configurar un laboratorio desde cero es solo la mitad del trabajo profesional: la verdadera prueba en NOC y exámenes prácticos consiste en **aislar fallas silenciosas** cuando la topología está operando y un parámetro incorrecto rompe la convergencia.

## 1. Matriz de Causas de Fallo en Adyacencia OSPFv2

Si `show ip ospf neighbor` no muestra `FULL`, revisa esta tabla en orden:

| Síntoma / Estado | Causa Más Frecuente | Comando de Verificación |
| :--- | :--- | :--- |
| Sin salida (vacío) | `passive-interface` activa o falta `network` / OSPF en interfaz | `show ip ospf interface brief` |
| `INIT` permanente | ACL filtrando multicast `224.0.0.5` en un sentido | `show access-lists` |
| `EXSTART / EXCHANGE` | MTU desigual en los dos extremos del enlace | `show interfaces Gi0/0 \| inc MTU` |
| `2-WAY` entre todos | Todas las interfaces con `ip ospf priority 0` (sin DR) | `show ip ospf interface Gi0/0` |
| No aparece vecino y log marca mismatch | Hello/Dead timers, Área o Autenticación distinta | `show ip ospf interface` + syslog |

```cisco
R1# show ip ospf neighbor
R1# show ip ospf interface GigabitEthernet0/0
R1# debug ip ospf adj
! (Desactivar luego con: undebug all)
```

## 2. Precedencia de Ruteo: Longest Prefix Match vs AD vs Métrica

Orden estricto de decisión al reenviar paquetes:

1. **Longest Prefix Match (LPM):** gana siempre la ruta con mayor longitud de máscara (`/30` > `/24` > `/16` > `0.0.0.0/0`), sin importar qué protocolo la instaló.
2. **Distancia Administrativa (AD):** solo compara protocolos distintos para **el mismo prefijo exacto** (Estática=1, eBGP=20, EIGRP=90, OSPF=110, iBGP=200).
3. **Métrica:** desempata entre rutas del mismo protocolo y prefijo.

## 3. Verificación Rápida de HSRP y Rutas Flotantes

```cisco
R1# show standby brief
R1# show ip route | include ^S|^O|^D
R1# traceroute 10.99.99.1 source Loopback0
```

## Errores comunes

- Comparar Distancia Administrativa entre `/24` y `/16`; la `/24` gana siempre por especificidad LPM.
- Dejar `auto-cost reference-bandwidth` en 100 Mbps en topologías mixtas Gigabit y FastEthernet.
- Olvidar configurar exactamente el mismo `reference-bandwidth` en todos los routers del área OSPF.

## Checklist antes de avanzar

- [ ] Enumerar los 5 parámetros obligatorios para adyacencia OSPF (Hello/Dead, Área, Subnet, MTU, Auth).
- [ ] Diagnosticar un vecino en `EXSTART` frente a `2-WAY`.
- [ ] Aplicar LPM antes que AD al leer `show ip route`.
