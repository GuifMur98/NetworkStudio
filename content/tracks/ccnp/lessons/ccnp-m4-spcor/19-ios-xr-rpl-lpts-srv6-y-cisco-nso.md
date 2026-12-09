---
title: "Cisco IOS-XR, RPL, LPTS, MPLS QoS, SRv6 y Orquestación con Cisco NSO"
order: 19
duration: 55
objectives:
  - "Operar el plano de gestión transaccional de Cisco IOS-XR (SysAdmin vs XR, commit en dos fases, commit confirmed y rollback)."
  - "Escribir políticas de enrutamiento modulares en RPL (Route Policy Language) y proteger el plano de control con LPTS y BGP Flowspec."
  - "Comparar los modelos MPLS QoS (Uniform, Pipe, Short Pipe), comprender SRv6 (uSID, End, End.DT4) y describir Cisco NSO (CDB, NEDs, FastMap)."
examTopics: ["SPCOR 1.2", "SPCOR 1.4", "SPCOR 1.5", "SPCOR 3.2", "SPCOR 5.3"]
lab: "ccnp-28-segment-routing-isis"
quiz:
  - q: "¿Cuál es la función del comando 'commit confirmed 60' al configurar un router Cisco IOS-XR?"
    options:
      - "Aplica la configuración candidata inmediatamente y revierte automáticamente al commit anterior si no se confirma con un segundo 'commit' dentro de 60 segundos."
      - "Guarda la configuración directamente en NVRAM sin validarla en el Target Configuration."
      - "Reinicia la máquina virtual SysAdmin después de 60 segundos para liberar memoria RAM."
      - "Compila la política RPL y la replica por BGP hacia todos los Route Reflectors."
    answer: 0
    explain: "commit confirmed actúa como salvavidas transaccional: si un cambio bloquea la sesión de gestión remota, IOS-XR ejecuta rollback automático al vencer el temporizador."
  - q: "En RPL (Route Policy Language) de Cisco IOS-XR, ¿qué ocurre cuando una ruta coincide con la sentencia 'pass' frente a 'done' dentro de un bloque 'if'?"
    options:
      - "'pass' marca la ruta como aceptada provisionalmente y continúa evaluando el resto de la política, mientras que 'done' acepta la ruta y termina inmediatamente la ejecución."
      - "'pass' descarta el prefijo silenciosamente y 'done' lo marca con etiqueta BGP no-export."
      - "Ambos detienen la evaluación en el primer bloque igual que 'permit' en route-map."
      - "'pass' solo funciona en políticas de entrada y 'done' únicamente en exportación OSPF."
    answer: 0
    explain: "En RPL existen tres acciones clave: drop (rechaza y sale), pass (acepta de forma tentativa y sigue evaluando sentencias posteriores) y done (acepta y finaliza)."
  - q: "En un backbone MPLS de operador, ¿qué modelo MPLS QoS preserva el marcado DSCP original del cliente intacto mientras permite al proveedor usar valores EXP/TC propios sin exponerlos al router CE destino?"
    options:
      - "Short Pipe (el PHP del último salto elimina la etiqueta MPLS y aplica el QoS de salida según el DSCP del cliente o política de red interna)."
      - "Uniform (copia y propaga el cambio de EXP hacia el DSCP interno del paquete IP al desencapsular)."
      - "Best-Effort Tunneled sin clasificación en el PE de ingreso."
      - "LPTS Punt Policing sobre el plano de control."
    answer: 0
    explain: "En Short Pipe el túnel MPLS tiene su propio dominio DiffServ (EXP) independiente del DSCP del cliente y el último salto (egress PE) aplica PHB usando la cabecera IP original del cliente."
  - q: "¿Qué rol cumple el algoritmo FastMap dentro de Cisco NSO (Network Services Orchestrator)?"
    options:
      - "Calcula dinámicamente el delta mínimo de configuración en los dispositivos (create, update, delete) para sincronizar un servicio YANG sin scripts de desaprovisionamiento manuales."
      - "Reemplaza el algoritmo SPF de IS-IS para calcular rutas SRv6 en menos de 10 ms."
      - "Actúa como firewall de plano de datos bloqueando ataques DDoS mediante BGP Flowspec."
      - "Emula interfaces GigabitEthernet dentro de hipervisores Tipo 2."
    answer: 0
    explain: "FastMap compara el estado deseado del modelo de servicio en la CDB con el estado previo y genera automáticamente los comandos exactos de creación, modificación o borrado vía NEDs."
---

## Para qué sirve este tema

Los núcleos de proveedores de servicios (ISPs, redes 5G y backbones *hyperscale*) operan sobre **Cisco IOS-XR** (NCS 5500, ASR 9000, Cisco 8000), un sistema operativo modular con procesos aislados en memoria, configuración transaccional en dos fases y lenguaje **RPL**. El examen **SPCOR (350-501)** exige dominar esta arquitectura junto con la protección del plano de control (**LPTS** y **BGP Flowspec**), los modelos **MPLS QoS**, la evolución hacia **SRv6** y la orquestación multivendor con **Cisco NSO**.

## Arquitectura IOS-XR: SysAdmin, Two-Phase Commit y RPL

En plataformas IOS-XR modernas de 64 bits (*eXR*), la gestión se divide en dos dominios aislados:
- **SysAdmin VM (`admin`):** Inventario hardware, tarjetas de línea, fuentes, ventilación y particionado SDR.
- **XR VM (`RP`):** Procesos independientes (`bgpd`, `isisd`, `rib`, `netconfd`). Si un demonio falla, se reinicia de forma aislada sin tumbar el resto del plano de control ni el reenvío en hardware.

Los cambios en `configure terminal` quedan en la *Target Configuration* hasta ejecutar **`commit`**. Para evitar desconexiones remotas se usa **`commit confirmed 60`**, que revierte todo automáticamente si no se confirma con un segundo `commit` antes de 60 segundos; `rollback configuration last 1` o `to <id>` deshace commits previos de forma atómica.

A diferencia de los `route-map` clásicos, **RPL (*Route Policy Language*)** ofrece conjuntos reutilizables (`prefix-set`, `community-set`), bloques `if / elseif / else` y parametrización (`$PREF`). Finaliza con `drop` implícito: **`pass`** acepta tentativamente y **continúa** evaluando el resto de la política, mientras **`done`** acepta y **finaliza** de inmediato.

| Característica | `route-map` (IOS-XE) | `route-policy` RPL (IOS-XR) |
| :--- | :--- | :--- |
| **Estructura** | Secuencias numéricas planas (`10`, `20`). | Lenguaje estructurado `if / elseif / else` anidado y parametrizable. |
| **Aceptación** | `permit` detiene evaluación (salvo `continue`). | `pass` continúa evaluando; `done` detiene evaluación. |
| **Conjuntos** | Referencia externa a `prefix-list` / `as-path`. | `prefix-set`, `as-path-set`, `community-set` integrados inline o referenciados. |

```text
prefix-set CLIENTES_VPN
  10.100.0.0/16 ge 24 le 24
end-set
!
route-policy BGP_IN_CUST($LP)
  if destination in CLIENTES_VPN then
    set local-preference $LP
    done
  else
    drop
  endif
end-policy
!
router bgp 65000
 neighbor 198.51.100.2
  address-family ipv4 unicast
   route-policy BGP_IN_CUST(200) in
commit confirmed 90
```

### Protección del Plano de Control: LPTS y BGP Flowspec

- **LPTS (*Local Packet Transport Services*):** Equivalente nativo y automático a CoPP en IOS-XR. Programa en hardware (*IFIB*) entradas por flujo para sesiones establecidas (BGP, OSPF, LDP, SSH) separando el *policing* de sesiones legítimas frente a paquetes desconocidos (*for-us*). Se inspecciona con `show lpts pifib hardware police`.
- **BGP Flowspec (RFC 8955):** Distribuye reglas de filtrado L3/L4 mediante BGP (AFI 1 SAFI 133) desde un controlador de seguridad hacia todos los PEs de borde para ejecutar `drop`, `rate-limit` o `redirect-vrf` (hacia centros de mitigación DDoS) directamente en el plano de datos.

## Modelos MPLS QoS: Uniform, Pipe y Short Pipe

Los routers `P` del núcleo MPLS conmutan usando únicamente los 3 bits **TC / EXP** de la etiqueta MPLS. Los tres modelos definen cómo interactúa el DSCP del cliente con el campo EXP del operador:

| Modelo MPLS QoS | En Ingress PE | En Egress PE / PHP | Uso habitual |
| :--- | :--- | :--- | :--- |
| **Uniform** | Copia DSCP del cliente al EXP MPLS. | Copia EXP saliente de vuelta al DSCP IP del cliente. | Red privada unificada bajo el mismo dominio QoS. |
| **Pipe** | Marca EXP propio preservando el DSCP original intacto. | Mantiene DSCP intacto; el PHB hacia el CE usa el EXP interno del core. | L3VPN donde el ISP impone su clasificación hacia el CE. |
| **Short Pipe** | Marca EXP propio preservando el DSCP del cliente. | PHP quita la etiqueta MPLS; el egress PE encola hacia el CE según el **DSCP original del cliente**. | Modelo estándar comercial para respetar SLAs DSCP del cliente. |

## SRv6 (uSID, End, End.DT4) y Cisco NSO

**SRv6 (RFC 8986)** transporta instrucciones de encaminamiento en direcciones IPv6 de 128 bits —o compactadas en **SRv6 uSID** de 16 bits por salto dentro de un único prefijo `/48`—, prescindiendo de LDP/MPLS:
- **`End`:** Decrementa segmentos y reenvía al siguiente nodo del camino (análogo a Node-SID).
- **`End.X`:** Reenvía por un enlace físico concreto hacia un vecino (análogo a Adjacency-SID).
- **`End.DT4` / `End.DT6`:** Desencapsula el paquete en el PE destino y realiza *lookup* IPv4/IPv6 dentro de la **VRF** L3VPN correspondiente.

```text
segment-routing
 srv6
  locators
   locator MAIN
    micro-segment behavior unode psp-usd
    prefix fc00:0:1::/48
!
router isis CORE
 address-family ipv6 unicast
  segment-routing srv6
   locator MAIN
```

Por su parte, **Cisco NSO (*Network Services Orchestrator*)** automatiza servicios de red mediante tres piezas clave: la base de datos YANG **CDB** (estado deseado y copia de red), los adaptadores **NEDs** (*Network Element Drivers* para CLI/NETCONF/gNMI multivendor) y el motor reactivo **FastMap**, que calcula automáticamente el delta mínimo de configuración (`create`, `update`, `delete`) garantizando transacciones atómicas y detección de deriva (`check-sync`).

## Errores comunes

- **Salir de configuración en IOS-XR sin ejecutar `commit`:** Los cambios permanecen sin aplicar en el *buffer* privado del usuario.
- **Usar `pass` al final de una condición RPL asumiendo que detiene la política:** `pass` continúa hacia las sentencias siguientes, donde un `else drop` posterior podría rechazar el prefijo.
- **Confundir `Pipe` y `Uniform`:** Si el CE receptor recibe paquetes con el DSCP reescrito, el core opera en `Uniform`, no en `Pipe` ni `Short Pipe`.
- **Editar por CLI equipos gestionados por Cisco NSO sin `sync-from`:** Genera estado *out-of-sync* en la CDB bloqueando futuros despliegues de servicio.

## Checklist antes de avanzar

- [ ] Diferencio SysAdmin VM y XR VM y aplico cambios seguros con `commit confirmed` y `rollback configuration`.
- [ ] Redacto políticas **RPL** (`prefix-set`, `pass`, `done`, `drop`) y comprendo **LPTS** y **BGP Flowspec**.
- [ ] Contrasto **Uniform**, **Pipe** y **Short Pipe** en MPLS QoS.
- [ ] Identifico comportamientos **SRv6** (`uSID`, `End`, `End.DT4`) y arquitectura **Cisco NSO** (**CDB**, **NEDs**, **FastMap**).
