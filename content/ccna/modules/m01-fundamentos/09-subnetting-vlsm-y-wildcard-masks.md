---
title: "Subnetting Avanzado, VLSM y Cálculo de Máscaras Wildcard"
order: 9
duration: 55
objectives:
  - "Dominar el cálculo rápido de subredes, direcciones de red, primer/último host y broadcast mediante el método del salto."
  - "Diseñar planes de direccionamiento VLSM (Variable Length Subnet Mask) optimizando el espacio de direcciones sin solapamientos."
  - "Calcular máscaras Wildcard exactas para ACLs, OSPF y EIGRP."
examTopics: ["1.6", "1.7", "1.7.a"]
lab: "lab-02-subnetting-y-vlsm"
quiz:
  - q: "¿Cuál es la dirección de broadcast de la subred a la que pertenece el host 172.16.45.78/26?"
    options:
      - "172.16.45.127"
      - "172.16.45.63"
      - "172.16.45.95"
      - "172.16.45.255"
    answer: 0
    explain: "Un prefijo /26 equivale a 255.255.255.192 (salto = 256 - 192 = 64). Las subredes en el 4º octeto son .0, .64, .128. El host .78 cae en la subred 172.16.45.64/26, cuyo broadcast es .127."
  - q: "En un diseño VLSM con los requerimientos de 100 hosts, 45 hosts, 12 hosts y un enlace WAN punto a punto de 2 hosts, ¿en qué orden estricto deben asignarse las subredes?"
    options:
      - "De mayor a menor requerimiento: 100 hosts (/25), 45 hosts (/26), 12 hosts (/28) y 2 hosts (/30)."
      - "De menor a mayor requerimiento para llenar primero los primeros bloques."
      - "Usando /24 para todos los segmentos sin importar la cantidad de hosts."
      - "En orden alfabético del nombre de la sede."
    answer: 0
    explain: "VLSM siempre asigna primero las subredes más grandes para respetar los límites de potencia de 2 y evitar desperdicio o solapamiento de direcciones."
  - q: "¿Cuál es la máscara Wildcard equivalente a una máscara de subred 255.255.248.0 (/21)?"
    options:
      - "0.0.7.255"
      - "0.0.8.255"
      - "0.0.15.255"
      - "0.0.248.0"
    answer: 0
    explain: "La Wildcard se obtiene restando cada octeto de la máscara a 255.255.255.255: 255-255=0, 255-255=0, 255-248=7, 255-0=255 -> 0.0.7.255."
  - q: "¿Cuántas direcciones IP utilizables para hosts ofrece una subred /28?"
    options:
      - "14 hosts utilizables"
      - "16 hosts utilizables"
      - "30 hosts utilizables"
      - "6 hosts utilizables"
    answer: 0
    explain: "Con /28 quedan 32 - 28 = 4 bits de host. 2^4 - 2 = 16 - 2 = 14 direcciones asignables (se descuentan red y broadcast)."
---

## Para qué sirve este tema

El **Subnetting** y **VLSM (Variable Length Subnet Mask)** constituyen la habilidad operativa más evaluada en ingeniería de redes. Dividir bloques IPv4 con precisión evita el agotamiento prematuro de direcciones privadas y públicas, impide solapamientos entre subredes en routers y permite diseñar políticas exactas con **máscaras Wildcard** al configurar listas de control de acceso (**ACL**), áreas **OSPF** y sentencias `network` en **EIGRP**. En el examen CCNA 200-301 v1.1 debes resolver cálculos de subred y broadcast en menos de un minuto sin calculadora.

## Método rápido del salto (número mágico)

Convertir cada octeto a binario funciona siempre, pero el método del **salto (block size)** acelera el cálculo mental para cualquier prefijo `/n`:

1. **Identifica el octeto interesante**: es el octeto donde la máscara en notación decimal punteada no vale ni `255` ni `0`. Por ejemplo, en `/26` (`255.255.255.192`) es el 4.º octeto; en `/21` (`255.255.248.0`) es el 3.º octeto.
2. **Calcula el salto**: resta el valor de la máscara en ese octeto a `256` (`Salto = 256 - octeto_máscara`).
3. **Ubica el bloque**: enumera los múltiplos del salto empezando en `0` (`0, salto, 2*salto, ...`). La dirección de red es el múltiplo inmediatamente inferior o igual al valor de la IP; el broadcast es `siguiente_múltiplo - 1` (poniendo `255` en los octetos posteriores si el octeto interesante es el 2.º o 3.º).

```text
Ejemplo A: 192.168.10.140 /27
- /27 equivale a 255.255.255.224 (4º octeto = 224)
- Salto = 256 - 224 = 32
- Múltiplos: 0, 32, 64, 96, 128, 160...
- .140 cae en el bloque [128 .. 159]:
  * Dirección de red: 192.168.10.128
  * Primer host:      192.168.10.129
  * Último host:      192.168.10.158
  * Broadcast:        192.168.10.159

Ejemplo B: 172.16.37.50 /21
- /21 equivale a 255.255.248.0 (3er octeto = 248)
- Salto = 256 - 248 = 8
- Múltiplos en 3er octeto: 0, 8, 16, 24, 32, 40...
- El 3er octeto (37) cae entre 32 y 40:
  * Red:       172.16.32.0/21
  * Broadcast: 172.16.39.255
  * Hosts:     172.16.32.1 hasta 172.16.39.254 (2046 hosts)
```

Para calcular cuántos hosts utilizables ofrece un prefijo `/n`, resta `n` a `32` para obtener los bits de host `h` y aplica `2^h - 2` (descontando dirección de red y broadcast). En enlaces WAN punto a punto se suele usar `/30` (2 hosts utilizables) o `/31` según RFC 3021 en interfaces soportadas.

## Planificación VLSM sin solapamientos

**VLSM** permite subdividir una subred en bloques de distintos tamaños según la necesidad real de cada departamento. Para evitar fragmentación y colisiones de rangos, **ordena siempre los requerimientos de mayor a menor cantidad de hosts** antes de asignar el primer bloque libre.

Supongamos el bloque base `10.10.0.0/24` para cuatro segmentos con 90, 40, 10 y 2 hosts:

| Segmento | Requerimiento | Bits de host (`h`) | Máscara elegida | Rango asignado (`Red - Broadcast`) |
| :--- | :---: | :---: | :--- | :--- |
| **LAN Principal** | 90 hosts | `7` (`2^7 - 2 = 126`) | `/25` (`255.255.255.128`) | `10.10.0.0 - 10.10.0.127` |
| **LAN Servidores** | 40 hosts | `6` (`2^6 - 2 = 62`) | `/26` (`255.255.255.192`) | `10.10.0.128 - 10.10.0.191` |
| **LAN Gestión** | 10 hosts | `4` (`2^4 - 2 = 14`) | `/28` (`255.255.255.240`) | `10.10.0.192 - 10.10.0.207` |
| **Enlace WAN R1-R2** | 2 hosts | `2` (`2^2 - 2 = 2`) | `/30` (`255.255.255.252`) | `10.10.0.208 - 10.10.0.211` |

Observa que quedan libres `10.10.0.212` hasta `10.10.0.255` (por ejemplo, un `/27` en `10.10.0.224/27` y varios `/30` adicionales) para crecimiento futuro sin alterar las subredes ya desplegadas.

## Cálculo y aplicación de máscaras Wildcard

En una máscara de subred convencional, un bit `1` indica coincidencia de red. En una **Wildcard Mask** (usada en ACLs estándar/extendidas, OSPF y EIGRP), la lógica es exactamente inversa:

- **`0`**: el bit de la IP **debe coincidir exactamente** con la dirección de referencia.
- **`1`**: el bit **se ignora** (acepta `0` o `1`).

Para cualquier bloque CIDR contiguo, se obtiene restando la máscara de subred a `255.255.255.255`:

```text
Máscara /21:      255.255.248.0
Resta desde:      255.255.255.255
---------------------------------
Wildcard /21:       0.  0.  7.255  -> 0.0.7.255
```

Aplicación directa en Cisco IOS:

```text
! Coincidir únicamente con el host 10.10.0.50 (equivale a host 10.10.0.50)
R1(config)# access-list 10 permit 10.10.0.50 0.0.0.0

! Anunciar exactamente el rango 172.16.32.0/21 en OSPF área 0
R1(config)# router ospf 1
R1(config-router)# network 172.16.32.0 0.0.7.255 area 0

! Coincidir con las subredes pares 192.168.0.0/24, 192.168.2.0/24, 192.168.4.0/24...
R1(config)# access-list 20 permit 192.168.0.0 0.0.254.255
```

El último ejemplo demuestra la potencia real de la Wildcard: a diferencia de una máscara de subred, sus bits `1` no tienen que ser contiguos, permitiendo emparejar direcciones pares o impares en una sola línea.

## Errores comunes

- **Asignar bloques VLSM de menor a mayor**: Dejar los bloques grandes para el final suele provocar alineaciones inválidas (por ejemplo, intentar ubicar un `/25` empezando en `.64` es imposible porque `.64` no es múltiplo de `128`).
- **Olvidar restar 2 al calcular hosts utilizables**: Una subred `/28` tiene 16 direcciones totales, pero solo `14` asignables a hosts porque la primera identifica la red y la última el broadcast.
- **Usar máscara de subred en lugar de Wildcard en ACLs**: Escribir `access-list 10 permit 192.168.1.0 255.255.255.0` hace que IOS interprete `255` como "ignorar los primeros tres octetos" y coincida solo con el último octeto `.0`.
- **No verificar el octeto correcto en prefijos menores a `/24`**: En `/22` o `/19`, el salto se aplica en el 3.º octeto y el 4.º octeto va completo de `.0` a `.255`.

## Checklist antes de avanzar

- [ ] Calculo red, primer host, último host y broadcast en segundos con el método del salto.
- [ ] Diseño un esquema VLSM completo ordenando segmentos de mayor a menor demanda.
- [ ] Verifico que ningún rango VLSM se solape ni empiece en una dirección que no sea múltiplo del salto.
- [ ] Convierto cualquier máscara de subred en su Wildcard (`255.255.255.255 - máscara`).
- [ ] Aplico Wildcard Masks correctamente en ACLs y comandos `network` de OSPF/EIGRP.
