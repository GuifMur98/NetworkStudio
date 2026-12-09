# Arquitectura SD-Access / Overlay: conceptos LISP y VXLAN

## Objetivos
- Diferenciar las funciones del plano de control (`LISP`: EID vs RLOC) y el plano de datos (`VXLAN`) en arquitecturas Campus Fabric / SD-Access.
- Preparar la identidad de nodo e interfaz `Loopback0` como Routing Locator (`RLOC`) en el underlay de la topología.
- Establecer conectividad underlay enrutada entre los nodos `R1`, `R2` y `R3` simulando Edge, Border y Control Plane.
- Validar la nomenclatura de dominio y la disponibilidad del RLOC en el router principal.

## Topología
```text
          +-------+
          |  R2   | (Control Plane / Map-Server)
          |vios-l3|
          +-------+
         /         \
 Gi0/0  /           \ Gi0/0
+-------+           +-------+
|  R1   |===========|  R3   |
|vios-l3|   Gi0/1   |vios-l3|
+-------+           +-------+
(Edge RLOC)        (Border RLOC)
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Rol en arquitectura Overlay |
| :--- | :--- | :--- | :--- |
| R1 (`LISP-FABRIC-R1`) | Lo0 | `10.255.0.1/32` | RLOC Overlay Endpoint (Edge) |
| R1 | Gi0/0 | `10.20.1.1/30` | Enlace Underlay hacia R2 |
| R2 | Gi0/0 / Lo0 | `10.20.2.1/30` | Nodo Underlay / Map-Server |
| R3 | Gi0/0 / Lo0 | `10.20.3.1/30` | Nodo Underlay / Border |

## Tareas
1. Configura el hostname `LISP-FABRIC-R1` en `R1` para identificarlo dentro del dominio de arquitectura Fabric.
2. Configura la interfaz `Loopback0` de `R1` con dirección `10.255.0.1/32` y descripción `RLOC Overlay Endpoint`.
3. Configura las interfaces físicas `Gi0/0` y `Gi0/1` en `R1`, `R2` y `R3` con enrutamiento underlay (OSPF) para garantizar alcanzabilidad entre RLOCs.
4. Documenta en tu verificación cómo LISP resuelve un `EID` (IP del host final) hacia un `RLOC` (IP Loopback del switch Edge) antes de encapsular la trama en VXLAN.

## Verificación
- Ejecuta `show running-config | include domain|hostname` en `R1` para confirmar la identidad `LISP-FABRIC-R1`.
- Ejecuta `show ip interface brief` en `R1` para verificar que `Loopback0` (`10.255.0.1`) está `up/up`.
- Ejecuta `show ip route` para comprobar la alcanzabilidad underlay entre los RLOCs de `R1`, `R2` y `R3`.

## Preguntas de repaso
1. **¿Qué papel cumplen LISP y VXLAN dentro de Cisco SD-Access?**  
   LISP actúa como plano de control mapeando identificadores de endpoint (`EID`) a ubicaciones físicas (`RLOC`), mientras que VXLAN actúa como plano de datos encapsulando las tramas L2/L3 del usuario con cabeceras UDP y VNI/SGT sobre el underlay IP.
2. **¿Por qué los RLOC casi siempre se configuran sobre interfaces `Loopback` con máscara `/32`?**  
   Porque una interfaz Loopback nunca cae mientras exista una ruta underlay alternativa en la red, otorgando estabilidad al túnel VXLAN ante fallos de enlaces físicos individuales.
3. **¿Qué función desempeña el `Map-Server / Map-Resolver` en LISP?**  
   Almacena la base de datos dinámica `EID-to-RLOC` registrada por los nodos Edge y responde a las consultas de resolución cuando un nodo necesita saber detrás de qué RLOC se encuentra un host destino.
