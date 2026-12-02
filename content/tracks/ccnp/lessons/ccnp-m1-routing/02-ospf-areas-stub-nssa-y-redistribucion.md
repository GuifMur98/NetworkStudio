---
title: "OSPF a Escala (LSAs, Stub/NSSA) y Redistribución Mutua Libre de Bucles"
order: 2
duration: 55
objectives:
  - "Identificar tipos de LSA OSPFv2 (1, 2, 3, 4, 5 y 7) y sus ámbitos de propagación."
  - "Reducir tablas LSDB en sucursales usando áreas Stub, Totally Stubby, NSSA y Totally NSSA."
  - "Diseñar redistribución mutua de dos puntos entre OSPF y EIGRP evitando bucles de dominio con Route-Maps + Route Tags."
examTopics: ["ENCOR-3.1", "SPCOR-2.2"]
lab: "ccnp-35-redistribucion-mutua-tags"
quiz:
  - q: "¿Qué tipo de área OSPF bloquea LSAs Type 3, 4 y 5 inyectando únicamente una ruta por defecto desde el ABR, pero permite un ASBR interno generando Type 7?"
    options:
      - "Totally NSSA (no-summary en área NSSA)"
      - "Stub estándar"
      - "Área 0 Backbone"
      - "Totally Stubby estándar"
    answer: 0
    explain: "Totally NSSA ('area X nssa no-summary' en el ABR) bloquea LSAs inter-área (Type 3/4) y externos (Type 5) permitiendo redistribución local vía LSA Type 7."
  - q: "¿Qué LSA genera un ABR en áreas estándar para anunciar redes pertenecientes a otra área OSPF?"
    options:
      - "LSA Type 3 (Summary Network LSA)"
      - "LSA Type 1 (Router LSA)"
      - "LSA Type 2 (Network LSA)"
      - "LSA Type 5 (AS External LSA)"
    answer: 0
    explain: "Type 1 y 2 permanecen dentro de su área; los ABRs resumen prefijos inter-área mediante LSA Type 3."
  - q: "¿Por qué la redistribución mutua en dos puntos entre EIGRP (AD 90/170) y OSPF (AD 110) puede crear suboptimización o bucles sin Route Tags?"
    options:
      - "Porque una ruta externa EIGRP tiene AD 170 (> AD 110 de OSPF), haciendo que el segundo router prefiera el camino OSPF de vuelta (domain loop)"
      - "Porque EIGRP no soporta máscaras /24"
      - "Porque OSPF usa TCP 179"
      - "Porque los tags cambian la MAC del puerto"
    answer: 0
    explain: "EIGRP External AD=170 es peor que OSPF AD=110; sin denegar rutas etiquetadas al re-redistribuir, el tráfico puede rebotar entre dominios."
  - q: "¿Qué parámetro requiere el comando 'redistribute ospf 1' dentro de EIGRP para que las rutas no queden con métrica infinita?"
    options:
      - "Definir la métrica semilla (metric BW Delay Reliability Load MTU o default-metric)"
      - "Añadir subnets únicamente"
      - "Activar split-horizon disabled"
      - "Asignar router-id 0.0.0.0"
    answer: 0
    explain: "Sin metric semilla explícita o default-metric, EIGRP asigna métrica infinita y descarta las rutas redistribuidas (salvo rutas conectadas/estáticas)."
---
## Para qué sirve este tema

Cuando una red supera decenas de routers o integra sucursales tras fusiones corporativas, mantener toda la topología en Área 0 degrada la convergencia. Las **áreas especiales OSPF** comprimen la LSDB mientras la **redistribución con Tags** une protocolos heterogéneos de forma determinista.

## 1. Mapa Rápido de LSAs y Áreas Especiales OSPF

| Tipo Área | LSA 1/2 | LSA 3 (Inter-Area) | LSA 4/5 (External) | LSA 7 (NSSA Ext) | Default `0.0.0.0/0` en ABR |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Estándar** | Sí | Sí | Sí | No | Manual |
| **Stub** | Sí | Sí | **No** | No | **Sí (auto Type 3)** |
| **Totally Stubby** | Sí | **No** | **No** | No | **Sí (auto Type 3)** |
| **NSSA** | Sí | Sí | **No** | **Sí** | Opcional (`default-information-originate`) |
| **Totally NSSA** | Sí | **No** | **No** | **Sí** | **Sí (auto Type 3)** |

## 2. Redistribución Mutua Segura con Route Tags

```cisco
route-map TAG_FROM_EIGRP deny 10
 match tag 110
route-map TAG_FROM_EIGRP permit 20
 set tag 90

route-map TAG_FROM_OSPF deny 10
 match tag 90
route-map TAG_FROM_OSPF permit 20
 set tag 110
```

Aplicar ambos Route-Maps en los dos routers de frontera (ASBR1 y ASBR2) impide que rutas originadas en OSPF reingresen desde EIGRP y viceversa.

## Errores comunes

- Olvidar la palabra clave `subnets` al redistribuir dentro de OSPF (`redistribute eigrp 100 subnets`), inyectando solo redes classful `/8 /16 /24`.
- Poner `no-summary` en TODOS los routers del área Stub (solo se coloca en el ABR).

## Checklist antes de avanzar

- [ ] Identificar origen y propagación de LSAs 1, 2, 3, 4, 5 y 7 con `show ip ospf database`.
- [ ] Aplicar `default-metric` al redistribuir en EIGRP y `subnets` en OSPF.
- [ ] Bloquear bucles de redistribución mutua con `match tag` / `set tag`.
