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

El **Subnetting** y **VLSM** constituyen la habilidad operativa diaria más evaluada en ingeniería de redes. Saber dividir bloques IP sin desperdiciar espacio y escribir máscaras **Wildcard** precisas evita errores críticos al configurar ACLs, NAT y procesos OSPF/EIGRP.

## 1. Método Rápido del Número Mágico (Salto)

Dada una dirección IP con prefijo `/n`:
1. **Localiza el octeto interesante** (el octeto donde la máscara no es `255` ni `0`).
2. **Calcula el salto (Block Size)**:
   $$\text{Salto} = 256 - \text{Valor de la máscara en ese octeto}$$
3. **Enumera los múltiplos del salto**: Cada múltiplo es una dirección de subred. El broadcast de esa subred es `(siguiente múltiplo - 1)`.

```text
Ejemplo: 192.168.10.140 /27
- /27 -> 255.255.255.224 (4º octeto = 224)
- Salto = 256 - 224 = 32
- Múltiplos: 0, 32, 64, 96, 128, 160...
- El host .140 cae entre 128 y 160:
  • Red:       192.168.10.128
  • 1er Host:  192.168.10.129
  • Últ. Host: 192.168.10.158
  • Broadcast: 192.168.10.159
```

## 2. Planificación VLSM Paso a Paso

Regla de oro de **VLSM (Variable Length Subnet Mask)**: **Ordena siempre los segmentos de mayor a menor demanda de hosts** ($2^h - 2 \ge \text{hosts}$).

| Segmento | Hosts Requeridos | Bits Host ($h$) | Prefijo Elegido | Bloque Asignado (sobre `10.10.0.0/24`) |
| :--- | :--- | :--- | :--- | :--- |
| **LAN Principal** | 90 hosts | 7 ($2^7-2=126$) | `/25` (`255.255.255.128`) | `10.10.0.0 – 10.10.0.127` |
| **LAN Servidores** | 40 hosts | 6 ($2^6-2=62$) | `/26` (`255.255.255.192`) | `10.10.0.128 – 10.10.0.191` |
| **LAN Gestión** | 10 hosts | 4 ($2^4-2=14$) | `/28` (`255.255.255.240`) | `10.10.0.192 – 10.10.0.207` |
| **Enlace WAN R1-R2** | 2 hosts | 2 ($2^2-2=2$) | `/30` (`255.255.255.252`) | `10.10.0.208 – 10.10.0.211` |

## 3. Cálculo de Máscaras Wildcard

En una máscara de subred normal, el `1` significa "coincide con la red". En una **Wildcard Mask** (usada en ACLs, OSPF, EIGRP), el significado es inverso:
- **`0`**: El bit **debe coincidir exactamente**.
- **`1`**: El bit **se ignora (cualquier valor)**.

$$\text{Wildcard} = 255.255.255.255 - \text{Máscara de Subred}$$

- Para un único host (`host 10.1.1.5`): Wildcard `0.0.0.0`.
- Para un `/30` (`255.255.255.252`): Wildcard `0.0.0.3`.
- Para un `/22` (`255.255.252.0`): Wildcard `0.0.3.255`.
- Para cualquier IP (`any`): Wildcard `255.255.255.255` sobre `0.0.0.0`.
