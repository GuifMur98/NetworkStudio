---
title: "Redistribución de Rutas, Route-Maps, Prefix-Lists, AD Tuning y PBR"
order: 13
duration: 50
objectives:
  - "Diseñar redistribución mutua multipunto entre OSPF, EIGRP y BGP utilizando métricas semilla (seed metrics) correctas."
  - "Filtrar y etiquetar prefijos mediante ip prefix-list y route-map para prevenir bucles de enrutamiento y suboptimización."
  - "Ajustar la Distancia Administrativa (AD) por protocolo o por prefijo y redirigir tráfico dinámicamente con PBR e IP SLA."
examTopics: ["ENARSI 1.1", "ENARSI 1.2", "ENARSI 1.3", "ENARSI 1.4", "ENARSI 1.5", "ENARSI 1.6"]
lab: "ccnp-35-redistribucion-mutua-tags"
quiz:
  - q: "¿Por qué falla silenciosamente una redistribución desde OSPF hacia EIGRP cuando no se especifica la métrica semilla?"
    options:
      - "Porque EIGRP asigna por defecto una métrica infinita a rutas redistribuidas desde otros IGP y no las anuncia."
      - "Porque OSPF bloquea el envío de LSA Tipo 5 hacia routers EIGRP vecinos."
      - "Porque EIGRP exige obligatoriamente autenticación MD5 antes de importar rutas externas."
      - "Porque IOS convierte automáticamente la métrica OSPF en costo Tipo E1 incompatible con EIGRP."
    answer: 0
    explain: "EIGRP no conoce el significado del costo OSPF, por lo que asigna métrica infinita salvo que exista default-metric o metric en el comando redistribute."
  - q: "¿Cuál es la diferencia fundamental entre una ACL estándar y una ip prefix-list al emparejar rutas en BGP o un IGP?"
    options:
      - "La prefix-list evalúa tanto el prefijo de red como la longitud exacta o rango de máscara (ge/le), mientras una ACL estándar en route-map no distingue máscaras contiguas con precisión."
      - "La prefix-list filtra paquetes en el plano de datos y la ACL solo en el plano de control."
      - "La prefix-list únicamente soporta IPv6 y no puede aplicarse dentro de un route-map IPv4."
      - "La ACL estándar siempre tiene menor consumo de CPU que una prefix-list en tablas BGP completas."
    answer: 0
    explain: "ip prefix-list verifica bits de red y longitud de prefijo (con operadores ge y le), lo que evita coincidencias accidentales sobre subredes superpuestas."
  - q: "En una redistribución mutua de dos puntos entre EIGRP (AD interna 90 / externa 170) y OSPF (AD 110), ¿qué peligro aparece cuando una ruta interna de EIGRP pasa a OSPF?"
    options:
      - "El segundo ASBR aprende la ruta por OSPF con AD 110, la prefiere frente a EIGRP externo (AD 170) si hubo doble redistribución o provoca suboptimización al reinyectarse con AD menor."
      - "OSPF cambia automáticamente su AD interna a 170 para igualarla con EIGRP."
      - "EIGRP descarta todas las rutas con AD 110 sin importar el route-map."
      - "El router reinicia las adyacencias OSPF por conflicto de Router-ID."
    answer: 0
    explain: "Al pasar por OSPF (AD 110), una ruta externa de EIGRP (AD 170) adquiere mejor Distancia Administrativa en el segundo ASBR, generando realimentación de rutas o rutas subóptimas."
  - q: "¿Qué ocurre en Policy-Based Routing (PBR) cuando se usa 'set ip next-hop verify-availability' junto con un objeto track de IP SLA y la sonda cae?"
    options:
      - "PBR omite ese next-hop inalcanzable y continúa al siguiente next-hop disponible o a la tabla de enrutamiento RIB normal."
      - "El router apaga administrativamente la interfaz física donde se aplicó ip policy route-map."
      - "Los paquetes quedan retenidos en memoria hasta que el objeto track regrese a estado Up."
      - "El router envía mensajes ICMP Redirect hacia el cliente origen."
    answer: 0
    explain: "verify-availability condiciona el salto siguiente al estado Up del objeto track; si falla, el router evalúa la siguiente alternativa o recurre a la RIB estándar."
---

## Para qué sirve este tema

En redes empresariales rara vez existe un único protocolo de enrutamiento. Fusiones corporativas, migraciones de EIGRP hacia OSPF o interconexiones entre el núcleo LAN y enlaces WAN BGP obligan a intercambiar prefijos entre dominios heterogéneos. Sin métricas semilla correctas, filtrado granular y ajuste de Distancia Administrativa (**AD**), surgen bucles y rutas subóptimas. Cuando además la IP destino no basta para encaminar el tráfico —por ejemplo, VoIP por MPLS y navegación por banda ancha—, entra en juego **Policy-Based Routing (PBR)** con **IP SLA**, núcleo del examen **ENARSI (300-410)**.

## Redistribución Mutua y Métricas Semilla

Cada protocolo calcula sus rutas con métricas incompatibles entre sí (costo OSPF, vector compuesto EIGRP, ancho de ruta BGP). Por ello, al redistribuir en un router frontera (**ASBR**), el protocolo destino necesita una **métrica semilla (*seed metric*)** explícita:

| Protocolo destino | Métrica semilla por defecto | Parámetro recomendado | Detalle crítico en IOS-XE |
| :--- | :--- | :--- | :--- |
| **EIGRP** | Infinita (no anuncia rutas) | `metric 100000 100 255 1 1500` | Exige BW, Delay, Reliability, Load y MTU (o `default-metric`). |
| **OSPF** | `20` (Tipo E2); `1` desde BGP | `subnets metric-type 1` | Sin `subnets`, OSPF descarta subredes sin clase y solo redistribuye redes classful. |
| **IS-IS** | `0` (nivel L2 por defecto) | `redistribute ospf 1 metric 50 level-2` | Con `metric-style wide` admite costos de 24 bits. |
| **BGP** | Copia la métrica IGP al `MED` | `match internal external 1 external 2` | Por defecto `redistribute ospf` omite rutas OSPF externas (E1/E2). |

```text
configure terminal
router eigrp CORP
 address-family ipv4 unicast autonomous-system 100
  topology base
   redistribute ospf 1 metric 1000000 10 255 1 1500 route-map OSPF-TO-EIGRP
  exit-address-family
!
router ospf 1
 redistribute eigrp 100 subnets metric 50 metric-type 1 route-map EIGRP-TO-OSPF
!
router bgp 65100
 address-family ipv4 unicast
  redistribute ospf 1 match internal external 1 external 2
```

## Prefix-Lists, Route-Maps, Tags y AD Tuning

Las ACL estándar solo evalúan bits de dirección mediante *wildcard*, siendo imprecisas para filtrar prefijos con máscaras variables. Una **`ip prefix-list`** valida tanto la red base como la longitud exacta o rango de máscara mediante `ge` y `le` (p. ej., `permit 10.0.0.0/8 ge 24 le 30` acepta `/24` a `/30` y bloquea `/8`).

Cuando existen **dos o más ASBRs** conectando OSPF y EIGRP (`ASBR1` y `ASBR2`), ocurre realimentación de rutas (*domain loop*): una ruta externa EIGRP (`AD 170`) redistribuida en `ASBR1` hacia OSPF adquiere `AD 110` en `ASBR2`, superando a la copia original EIGRP (`170`). Esto provoca que `ASBR2` prefiera OSPF y reinyecte el prefijo de vuelta a EIGRP. La solución combina dos controles:

1. **Etiquetado anti-bucles (`set tag` / `match tag`):** Se marca cada prefijo al cruzar la frontera y se bloquea su reentrada en ambos ASBRs mediante `route-map` secuencial (recordando que todo `route-map` finaliza con un `deny` implícito; múltiples líneas `match` de distinto tipo aplican lógica **AND**, y varios valores en una línea aplican **OR**).
2. **AD Tuning (`distance`):** Para evitar también la suboptimización local en el ASBR sin depender solo del *tag*, se eleva la AD externa de OSPF (`175 > 170`) o se ajusta por vecino/prefijo.

| Mecanismo AD Tuning | Comando CLI en IOS-XE | Efecto en la RIB |
| :--- | :--- | :--- |
| **OSPF externo** | `distance ospf external 175` | Hace que EIGRP externo (`170`) gane frente a OSPF E1/E2 (`175`). |
| **EIGRP interno/externo** | `distance eigrp 90 105` | Prioriza EIGRP externo (`105`) sobre OSPF (`110`). |
| **Selectivo por origen** | `distance 175 172.16.1.1 0.0.0.0 ACL_PREF` | Penaliza solo prefijos concretos anunciados por un vecino específico. |

```text
ip prefix-list SOLO_CORP seq 10 permit 10.0.0.0/8 le 30
!
route-map EIGRP-TO-OSPF deny 10
 match tag 110
route-map EIGRP-TO-OSPF permit 20
 match ip address prefix-list SOLO_CORP
 set tag 90
!
route-map OSPF-TO-EIGRP deny 10
 match tag 90
route-map OSPF-TO-EIGRP permit 20
 set tag 110
!
router ospf 1
 distance ospf external 175
```

## Policy-Based Routing (PBR) con IP SLA

**PBR** intercepta tráfico entrante en una interfaz (`ip policy route-map`) antes de consultar la tabla RIB, permitiendo redirigir por IP origen, puertos TCP/UDP o DSCP (o `ip local policy route-map` para tráfico originado por el propio router). Para impedir agujeros negros si el siguiente salto falla aguas arriba, se combina `set ip next-hop verify-availability` con **IP SLA** y **Object Tracking**:

```text
ip sla 10
 icmp-echo 198.51.100.1 source-interface GigabitEthernet0/0
 frequency 5
ip sla schedule 10 life forever start-time now
!
track 10 ip sla 10 reachability
 delay down 10 up 15
!
ip access-list extended ACL_FINANZAS
 permit ip 192.168.50.0 0.0.0.255 any
!
route-map PBR_SALIDA permit 10
 match ip address ACL_FINANZAS
 set ip next-hop verify-availability 198.51.100.1 10 track 10
 set ip next-hop 203.0.113.1
!
interface GigabitEthernet0/2
 ip policy route-map PBR_SALIDA
```

Comandos clave de verificación: `show ip route <prefijo>` (muestra AD, métrica y tag ganador), `show ip ospf database external` / `show ip eigrp topology` (inspeccionan tags externos), `show route-map PBR_SALIDA` (contadores de paquetes redirigidos) y `show track 10` / `show ip sla statistics 10`.

## Errores comunes

- **Omitir `subnets` al redistribuir hacia OSPF:** Causa pérdida silenciosa de todas las subredes sin clase, anunciando únicamente límites classful.
- **Aplicar `ip policy route-map` en la interfaz de salida:** PBR evalúa únicamente paquetes recibidos en sentido *ingress* en la interfaz cliente.
- **Usar `set ip next-hop` sin `verify-availability` ni `track`:** Si el proveedor falla tras el primer salto Ethernet, el tráfico termina en *blackhole* mientras la interfaz local permanezca `Up/Up`.
- **Olvidar el bloque `permit` tras un `deny` en `route-map`:** El `deny` implícito final bloqueará todas las rutas restantes del proceso de redistribución.
- **Aplicar `distance` asimétrico:** Ajustar AD solo en `ASBR1` y omitirlo en `ASBR2` provoca trayectorias asimétricas ante fallos.

## Checklist antes de avanzar

- [ ] Configuro métricas semilla explícitas al redistribuir en EIGRP, OSPF (`subnets`) y BGP (`match internal external`).
- [ ] Filtro prefijos con `ip prefix-list` (`ge`/`le`) y evito bucles multipunto usando `set tag` / `match tag` simétricos.
- [ ] Resuelvo suboptimización entre dominios ajustando `distance ospf external` o `distance eigrp`.
- [ ] Implemento PBR (`ip policy route-map`) con `verify-availability` vinculado a `ip sla` y `track`.
- [ ] Verifico rutas, tags y contadores mediante `show ip route`, `show route-map` y `show track`.
