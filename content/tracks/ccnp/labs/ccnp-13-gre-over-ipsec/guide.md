# VRF-lite y GRE sobre IPsec entre sedes

## Objetivos
- Establecer un túnel punto a punto GRE (`Tunnel0`) entre las sedes `R1` y `R3` atravesando la red de tránsito `R2`.
- Proteger el tráfico encapsulado GRE mediante una política ISAKMP/IKEv1, transform-set en modo `transport` y `crypto ipsec profile`.
- Configurar enrutamiento dinámico OSPF sobre la interfaz de túnel para propagar redes internas de forma cifrada.
- Validar la encapsulación `GRE/IP`, el perfil IPsec activo y las asociaciones de seguridad (SA).

## Topología
```text
          +-------+
          |  R2   | (Tránsito / ISP)
          |vios-l3|
          +-------+
         /         \
 Gi0/0  /           \ Gi0/0
+-------+           +-------+
|  R1   |===========|  R3   |
|vios-l3|  Tunnel0  |vios-l3|
+-------+ (GRE/IPsec)+------+
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Función |
| :--- | :--- | :--- | :--- |
| R1 | Gi0/0 / Lo0 | `10.13.1.1/30` | Underlay hacia tránsito / Loopback local |
| R1 | Tunnel0 | `172.16.0.1/30` | Extremo local del túnel GRE/IPsec |
| R2 | Gi0/0 / Lo0 | `10.13.2.1/30` | Router de tránsito underlay |
| R3 | Gi0/0 / Lo0 | `10.13.3.1/30` | Underlay remoto (`10.1.13.2` destino) |
| R3 | Tunnel0 | `172.16.0.2/30` | Extremo remoto del túnel GRE/IPsec |

## Tareas
1. Configura la conectividad IP underlay entre `R1`, `R2` y `R3` de forma que los extremos de origen y destino del túnel sean alcanzables.
2. Define la política ISAKMP (cifrado AES, autenticación `pre-share`, grupo DH 14) y la clave precompartida (`GREsec2025`) en `R1` y `R3`.
3. Crea un `crypto ipsec transform-set TS-GRE` en modo `transport` y asígnalo a un `crypto ipsec profile PROF-GRE`.
4. Configura la interfaz `Tunnel0` con direccionamiento `172.16.0.1/30` en `R1` y `172.16.0.2/30` en `R3`, definiendo origen, destino y protección `ipsec profile PROF-GRE`.
5. Habilita OSPF sobre `Tunnel0` y las Loopbacks internas ajustando MTU/MSS si es necesario para evitar fragmentación.

## Verificación
- Ejecuta `show interface Tunnel0` en `R1` y verifica que el protocolo de línea está `up` y la encapsulación figura como `GRE/IP`.
- Ejecuta `show crypto ipsec profile` en `R1` para confirmar la existencia de `PROF-GRE` con su transform-set asociado.
- Comprueba el cifrado activo de paquetes con `show crypto ipsec sa` y la adyacencia OSPF con `show ip ospf neighbor`.

## Preguntas de repaso
1. **¿Por qué se prefiere `mode transport` en lugar de `mode tunnel` al proteger GRE con IPsec?**  
   Como GRE ya añade una cabecera IP externa, usar IPsec en modo `transport` evita duplicar otra cabecera IP completa y ahorra 20 bytes de sobrecarga por paquete.
2. **¿Qué ventaja tiene `tunnel protection ipsec profile` frente a las `crypto map` clásicas?**  
   Elimina la necesidad de ACL de tráfico interesante (`crypto ACL`) y se aplica directamente a la interfaz lógica, simplificando la configuración en túneles GRE y DMVPN.
3. **¿Por qué es necesario ajustar `ip mtu 1400` y `ip tcp adjust-mss 1360` en interfaces `Tunnel` protegidas con IPsec?**  
   Las cabeceras GRE (4 B) e IPsec ESP + padding añaden sobrecarga; reducir MTU/MSS evita fragmentación en el underlay y mejora el rendimiento TCP.
