# BGP Communities, RT Constraints y Route Reflectors en Core SP

## Objetivos
- Habilitar el formato estándar `AA:NN` (`ip bgp-community new-format`) para etiquetar prefijos BGP con comunidades operativas.
- Crear un `route-map` (`MARK-CUST`) que agregue comunidades estándar (`65000:100 additive`) sin sobreescribir etiquetas previas.
- Configurar sesiones iBGP en el núcleo Service Provider propagando tanto comunidades estándar como extendidas (`send-community both`).
- Comprender el escalado de iBGP mediante Route Reflectors (`route-reflector-client`) y filtrado por comunidades.

## Topología
```text
          +-------+
          |  P1   | (Route Reflector)
          |vios-l3|
          +-------+
         /         \
+-------+           +-------+
|  PE1  |           |  PE2  |
|vios-l3|           |vios-l3|
+-------+           +-------+
         \         /
          +-------+
          |  P2   |
          |vios-l3|
          +-------+
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Rol BGP AS 65000 |
| :--- | :--- | :--- | :--- |
| PE1 | Gi0/0 / Lo0 | `10.33.1.1/30` | Cliente RR / Etiquetado `65000:100` |
| P1 | Gi0/0 / Lo0 | `10.33.2.1/30` | Route Reflector (`route-reflector-client`) |
| P2 | Gi0/0 / Lo0 | `10.33.3.1/30` | Core IGP OSPF de respaldo |
| PE2 | Gi0/0 / Lo0 | `10.33.4.1/30` (`4.4.4.4/32`) | Cliente RR remoto |

## Tareas
1. Configura el direccionamiento IP base e IGP OSPF Área 0 en `PE1`, `P1`, `P2` y `PE2` para alcanzar todas las Loopbacks.
2. En `PE1`, habilita `ip bgp-community new-format` y define `route-map MARK-CUST permit 10` con `set community 65000:100 additive`.
3. Configura `router bgp 65000` en `PE1`, `P1` y `PE2` designando a `P1` como Route Reflector para `PE1` y `PE2` (y peering directo `4.4.4.4` según el escenario).
4. Habilita `neighbor <ip> send-community both` en las sesiones BGP para transmitir comunidades estándar y extendidas.
5. Aplica el `route-map MARK-CUST` al anunciar una red local en `PE1` y verifica que `PE2` recibe la comunidad `65000:100`.

## Verificación
- Ejecuta `show running-config | section router bgp` en `PE1` y confirma la presencia de `send-community`.
- Ejecuta `show ip bgp <prefijo>` en `PE1` y `PE2` para verificar que la comunidad `65000:100` acompaña al prefijo anunciado.

## Preguntas de repaso
1. **¿Por qué es necesario configurar explícitamente `send-community both` en Cisco IOS?**  
   Por defecto, Cisco IOS elimina las comunidades BGP al enviar actualizaciones a vecinos; `send-community both` habilita la propagación tanto de comunidades estándar (`AA:NN`) como extendidas (Route Targets en MPLS L3VPN).
2. **¿Qué problema resuelve la palabra clave `additive` en `set community 65000:100 additive`?**  
   Evita borrar las comunidades que el prefijo ya traía consigo, añadiendo `65000:100` a la lista existente.
3. **¿Cómo evita bucles de enrutamiento un Route Reflector cuando refleja rutas iBGP?**  
   Mediante los atributos opcionales no transitivos `ORIGINATOR_ID` (Router-ID del originador) y `CLUSTER_LIST` (lista de Cluster-IDs atravesados); si un router ve su propio ID en alguno, descarta la ruta.
