---
title: "IS-IS (Intermediate System to Intermediate System): Niveles, NET, DIS y TLVs"
order: 11
duration: 55
objectives:
  - "Comprender la arquitectura jerárquica de IS-IS (Level 1, Level 2, Level 1/2), diferencias frente a OSPF y encapsulación directa sobre Capa 2 CLNS."
  - "Construir direcciones NSAP/NET válidas (AFI, Area ID, System ID, NSEL) y configurar adyacencias punto a punto y broadcast."
  - "Analizar la elección del DIS (Designated Intermediate System), métricas Narrow vs Wide (TLVs) y Route Leaking L2 -> L1."
examTopics: ["ENCOR 3.1", "SPCOR 2.1", "ENARSI 1.3"]
lab: "ccnp-52-isis-multiarea-wide-metrics-y-route-leaking"
quiz:
  - q: "¿Cómo se encapsulan los paquetes de control de IS-IS (Hello, LSP, CSNP, PSNP) en una red Ethernet?"
    options:
      - "Directamente sobre tramas Capa 2 IEEE 802.2 LLC / ISO CLNS (sin cabecera IP), haciéndolo independiente de IPv4/IPv6"
      - "Dentro de datagramas UDP puerto 520"
      - "Sobre TCP puerto 179 como BGP"
      - "Encapsulados en protocolo IP número 89 igual que OSPF"
    answer: 0
    explain: "IS-IS opera directamente sobre la capa de enlace de datos (L2 CLNS), por lo que no depende de direcciones IP en enlaces para formar adyacencias y transporta IPv4 e IPv6 en los mismos TLVs."
  - q: "¿Qué diferencia clave existe entre un DIS (Designated Intermediate System) en IS-IS y un DR en OSPF?"
    options:
      - "En IS-IS la elección de DIS sí es preemptive, todos los routers forman adyacencia completa con todos (malla de adyacencias, sin Backup DIS) y el DIS envía CSNP cada 10s"
      - "IS-IS elige un BDIS de respaldo obligatorio sin preemption"
      - "El DIS en IS-IS siempre se elige por el System ID más bajo"
      - "Solo los routers Level 1 eligen DIS"
    answer: 0
    explain: "En IS-IS gana la mayor prioridad (defecto 64) y mayor SNPA/MAC; es preemptive, no existe BDIS y el DIS solo genera el Pseudonode LSP e inunda CSNPs periódicos."
  - q: "En una dirección NET '49.0001.1921.6800.1001.00', ¿qué representa cada segmento?"
    options:
      - "49.0001 es el Area ID (AFI 49 privado + área 0001), 1921.6800.1001 es el System ID (6 bytes) y .00 es el selector NSEL"
      - "49.0001 es la IP Loopback y .00 es la máscara CIDR"
      - "1921.6800.1001 es el ASN de BGP"
      - "49 es el número de proceso OSPF y 0001 es la VLAN"
    answer: 0
    explain: "Una dirección NET ISO siempre termina en NSEL=00, precedida por 6 bytes de System ID único por router y el Area ID variable al inicio."
  - q: "¿Por qué es obligatorio configurar 'metric-style wide' en IS-IS moderno (MPLS-TE, Segment Routing, Multi-Topology)?"
    options:
      - "Las métricas Narrow originales limitan el costo a 63 por enlace (6 bits) y no soportan los sub-TLVs necesarios para TE o Prefix-SID"
      - "Permite ejecutar OSPF dentro de los paquetes Hello de IS-IS"
      - "Aumenta la MTU Ethernet física a 9000 bytes automáticamente"
      - "Cifra las adyacencias IS-IS con AES-256"
    answer: 0
    explain: "Wide Metrics (RFC 5305) amplía el costo de enlace a 24 bits (hasta 16,777,215) y habilita TLVs extendidos imprescindibles para Segment Routing, IPv6 y MPLS-TE."
---

## Para qué sirve este tema

Mientras las redes campus empresariales suelen usar OSPF, **IS-IS (ISO 10589 / RFC 1195)** es el IGP dominante en grandes **proveedores de servicios (ISPs), backbones Telecom, Cisco SD-Access Underlay y redes 5G**. Su diseño modular basado en **TLVs (Type-Length-Value)** y su encapsulación directa en Capa 2 independiente de IP lo hacen extremadamente escalable, veloz para converger y nativo para **Segment Routing (SR-MPLS/SRv6)** e **IPv6 Dual-Stack** dentro de una sola base de datos LSDB.

## Arquitectura Jerárquica: Niveles L1, L2 y Diferencias Frente a OSPF

En OSPF, los límites de área cortan por las *interfaces* de los ABRs; en **IS-IS**, las fronteras de área cortan por los **enlaces entre routers**, de modo que un router completo pertenece a un área (`Area ID`), existiendo tres roles:

| Nivel / Tipo | Función en Topología | Requisitos de Adyacencia | Analogía aproximada OSPF |
| :--- | :--- | :--- | :--- |
| **Level 1 (`L1`)** | Enrutamiento intra-área; conoce solo rutas de su área y usa ruta por defecto (`ATT bit`) hacia el L1/L2 más cercano | Mismo `Area ID` obligatorio | Router interno de Área *Totally Stubby* |
| **Level 2 (`L2`)** | Forma el **Backbone continuo** entre áreas; conoce rutas de todas las áreas L1 conectadas y prefijos L2 | Pueden tener distinto `Area ID` | Routers del Área `0` |
| **Level 1-2 (`L1/L2`)** | Mantiene **dos LSDB separadas** (L1 y L2); propaga prefijos L1 hacia L2 y marca el bit **`ATT` (Attached)** en su LSP L1 | L1 con misma área; L2 con cualquier área | Parecido a un `ABR`, pero a nivel de nodo completo |

```text
[ Área 49.0001 ]                 [ Backbone L2 Continuo ]                [ Área 49.0002 ]
  (R1: L1) -----(L1)----- (R2: L1/L2) ======(L2)====== (R3: L1/L2) -----(L1)----- (R4: L1)
                          [2 LSDBs]                    [2 LSDBs]
```

> **Matiz clásico de examen:** Por defecto en Cisco IOS/IOS-XE, un router IS-IS arranca como **`level-1-2`**, creando adyacencias tanto L1 como L2 por duplicado en cada enlace. En el núcleo Backbone debe fijarse explícitamente `is-type level-2-only` para evitar mantener dos bases LSDB idénticas innecesariamente.

## Direcciones NET / NSAP, Paquetes y Elección del DIS

Cada router IS-IS se identifica mediante una dirección **NET (*Network Entity Title*)** hexadecimal de 8 a 20 bytes:
- **`49.0001`** → **Area ID** (`49` = AFI privado equivalente a RFC 1918 + `0001` = Área 1).
- **`1921.6800.1001`** → **System ID** (`6 bytes` / 12 dígitos hex únicos en todo el dominio; típicamente derivados de la IP de `Loopback0` rellenada con ceros: `192.168.1.1` → `1921.6800.1001`).
- **`00`** → **NSEL (*N-Selector*)** siempre `00` en una NET de router.

### Tipos de PDUs IS-IS y Mecanismo DIS
1. **IIH (*IS-IS Hello*):** L1 LAN IIH, L2 LAN IIH y P2P IIH. Descubren vecinos y validan MTU (los Hellos IS-IS llevan *padding* hasta MTU completa para detectar incompatibilidades desde el inicio).
2. **LSP (*Link State PDU*):** Análogo al LSA en OSPF; describe vecinos y prefijos del router.
3. **CSNP (*Complete Sequence Number PDU*) y PSNP (*Partial SNP*):** Resumen completo e incrementales de la LSDB usados para sincronizar enlaces sin ACK explícito paquete a paquete en Ethernet.

En redes multiacceso Ethernet, IS-IS elige un **DIS** (*Designated Intermediate System*) con prioridad más alta (rango `0–127`, defecto `64`; desempata la MAC/SNPA mayor). A diferencia del DR de OSPF, el DIS **sí admite preemption**, no existe *Backup DIS* y genera un *Pseudonode LSP* emitiendo CSNPs cada 10 segundos.

## Métricas Wide, TLVs Multi-Topología y Route Leaking

En su especificación original ISO (Narrow Metrics), cada enlace tenía métrica máxima de `63` (6 bits) e IPv4 era un añadido. Las extensiones modernas (**RFC 5305 / 5120**) utilizan **Wide Metrics (`metric-style wide`)**:
- Costo de interfaz de **24 bits** (por defecto **`10`** en todas las interfaces sin importar si es 1G o 100G; en producción se ajusta manualmente o con `auto-cost` según ancho de banda).
- **TLV `135`** (Extended IP Reachability), **TLV `22`** (Extended IS Reachability para MPLS-TE/SR) y **TLV `236`/`235`** (IPv6 Reachability / **Multi-Topology** `multi-topology`).
- **Route Leaking (`L2 -> L1`):** Por defecto los routers L1 solo reciben una ruta por defecto hacia el L1/L2 más cercano (*routing subóptimo* si existen dos salidas). Configurar `redistribute isis ip level-2 into level-1` en los L1/L2 inyecta prefijos específicos L2 hacia el área L1 eligiendo la salida óptima.

## Configuración y Verificación en Cisco IOS-XE

```cisco
configure terminal
router isis BACKBONE
 net 49.0001.0102.5500.0001.00
 is-type level-2-only
 metric-style wide
 log-adjacency-changes
 passive-interface Loopback0
 !
 ! Opcional Dual-Stack IPv6 Multi-Topology:
 address-family ipv6
  multi-topology
 exit-address-family
!
interface Loopback0
 ip address 10.255.0.1 255.255.255.255
 ip router isis BACKBONE
 ipv6 address 2001:db8:255::1/128
 ipv6 router isis BACKBONE
!
interface GigabitEthernet0/0
 ip address 10.0.12.1 255.255.255.252
 ip router isis BACKBONE
 isis network point-to-point
 isis metric 100 level-2
 ipv6 address 2001:db8:12::1/64
 ipv6 router isis BACKBONE
end
```

```text
R1# show isis neighbors
System Id      Type Interface   IP Address      State Holdtime Circuit Id
R2             L2   Gi0/0       10.0.12.2       UP    26       00

R1# show isis database detail
R1# show clns interface GigabitEthernet0/0
R1# show ip route isis
```

## Errores comunes

- **Asignar el mismo `System ID` en dos routers distintos:** Aunque tengan áreas diferentes, provoca colisiones fatales de LSP y corrupción de la LSDB.
- **Olvidar `isis network point-to-point` en enlaces físicos entre exactamente 2 routers:** Desperdicia elección de DIS, genera Pseudonode LSP innecesario y retarda la convergencia frente a P2P directo.
- **No activar `metric-style wide` en todos los routers del dominio:** Mezclar un router Narrow con uno Wide rompe la visibilidad de rutas o impide propagar MPLS-TE / Segment Routing.
- **Dejar un área L1 particionada o conectar L1 con L1 de distinto `Area ID`:** Las adyacencias `L1` exigen estrictamente el mismo `Area ID`; entre áreas distintas la adyacencia solo sube como **`L2`**.

## Checklist antes de avanzar

- [ ] Construyo direcciones **NET** (`Area.SystemID.00`) únicas y comprendo los roles **L1**, **L2** y **L1/L2**.
- [ ] Contrasto IS-IS (L2 CLNS, **DIS** preemptive, TLVs) frente a OSPF (IP 89, DR/BDR no preemptive, LSAs).
- [ ] Habilito **`metric-style wide`**, **`isis network point-to-point`** y **Multi-Topology IPv6** en Cisco IOS-XE.
- [ ] Verifico adyacencias y LSDB mediante `show isis neighbors`, `show isis database` y `show clns protocol`.
