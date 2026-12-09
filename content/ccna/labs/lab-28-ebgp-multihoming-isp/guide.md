# eBGP: Peering con ISP y Multihoming empresarial

## Objetivos

- Configurar el protocolo Border Gateway Protocol (BGPv4) entre un Sistema Autónomo privado corporativo (AS 65001) y dos Proveedores de Internet (ISP-A AS 65100 e ISP-B AS 65200).
- Dominar el establecimiento de adyacencias eBGP (External BGP) directas y su máquina de estados (Idle, Connect, Active, OpenSent, OpenConfirm, Established).
- Publicar prefijos hacia Internet mediante la sentencia `network` de BGP verificando la condición de existencia previa en la RIB.
- Interpretar los atributos BGP fundamentales: **AS-Path**, **Next-Hop**, **Weight** y **Local Preference**.
- Comprobar la prevención de bucles mediante el descarte de prefijos que contengan el propio ASN en el atributo AS-Path.

---

## Topología

```text
       +-----------------------+              +-----------------------+
       |   ISP-A (AS 65100)    | <==========> |   ISP-B (AS 65200)    |
       |  Lo0: 8.8.8.8/32      |  Gi0/1 Gi0/1 |  Lo0: 1.1.1.1/32      |
       +-----------------------+              +-----------------------+
                \                                    /
          Gi0/0  \                                  /  Gi0/0
                  \                                /
                   +------------------------------+
                   |     R1-EDGE (AS 65001)       |
                   |   Lo0: 198.18.1.1/24         |
                   +------------------------------+
```

---

## Direccionamiento IP

| Dispositivo | Interfaz | Dirección IP | Máscara | Función |
| :--- | :--- | :--- | :--- | :--- |
| **R1-EDGE** | Gi0/0 | `203.0.113.2` | `255.255.255.252` (/30) | Enlace WAN a ISP-A |
| **R1-EDGE** | Gi0/1 | `198.51.100.2` | `255.255.255.252` (/30) | Enlace WAN a ISP-B |
| **R1-EDGE** | Loopback0 | `198.18.1.1` | `255.255.255.0` (/24) | Red Corporativa a Publicar |
| **ISP-A** | Gi0/0 | `203.0.113.1` | `255.255.255.252` (/30) | Enlace a R1-EDGE |
| **ISP-A** | Gi0/1 | `209.165.200.1` | `255.255.255.252` (/30) | Tránsito Inter-ISP |
| **ISP-A** | Loopback0 | `8.8.8.8` | `255.255.255.255` (/32) | Servicio DNS Público |
| **ISP-B** | Gi0/0 | `198.51.100.1` | `255.255.255.252` (/30) | Enlace a R1-EDGE |
| **ISP-B** | Gi0/1 | `209.165.200.2` | `255.255.255.252` (/30) | Tránsito Inter-ISP |
| **ISP-B** | Loopback0 | `1.1.1.1` | `255.255.255.255` (/32) | Servicio Cloud Público |

---

## Tareas

### Tarea 1 — Configuración inicial y direccionamiento
1. Asigna los nombres de equipo (`R1-EDGE`, `ISP-A`, `ISP-B`).
2. Configura las direcciones IPv4 en todas las interfaces físicas y Loopback según la tabla.
3. Asegura conectividad directa entre vecinos mediante comandos `ping` en los enlaces punto a punto.

### Tarea 2 — Configuración eBGP en R1-EDGE (AS 65001)
1. Inicia el proceso BGP con el Sistema Autónomo privado: `router bgp 65001`.
2. Asigna un Router-ID explícito: `bgp router-id 198.18.1.1`.
3. Declara los dos vecinos ISP externos:
   ```cisco
   neighbor 203.0.113.1 remote-as 65100
   neighbor 203.0.113.1 description ENLACE-PRIMARIO-ISP-A
   neighbor 198.51.100.1 remote-as 65200
   neighbor 198.51.100.1 description ENLACE-SECUNDARIO-ISP-B
   ```
4. Publica la red corporativa. **Nota:** La máscara debe coincidir exactamente con la que figura en la tabla de enrutamiento:
   ```cisco
   network 198.18.1.0 mask 255.255.255.0
   ```

### Tarea 3 — Configuración eBGP en ISP-A (AS 65100)
1. Inicia BGP: `router bgp 65100` con `bgp router-id 8.8.8.8`.
2. Declara al cliente y al ISP competidor:
   ```cisco
   neighbor 203.0.113.2 remote-as 65001
   neighbor 209.165.200.2 remote-as 65200
   network 8.8.8.8 mask 255.255.255.255
   ```

### Tarea 4 — Configuración eBGP en ISP-B (AS 65200)
1. Inicia BGP: `router bgp 65200` con `bgp router-id 1.1.1.1`.
2. Declara al cliente y al tránsito inter-proveedor:
   ```cisco
   neighbor 198.51.100.2 remote-as 65001
   neighbor 209.165.200.1 remote-as 65100
   network 1.1.1.1 mask 255.255.255.255
   ```

### Tarea 5 — Verificación y diagnóstico de BGP
1. En **R1-EDGE**, ejecuta `show ip bgp summary`. Comprueba que las columnas `State/PfxRcd` muestren un número entero (prefijos recibidos) en lugar de un estado como `Active` o `Idle`.
2. Ejecuta `show ip bgp`. Observa los símbolos:
   - `*`: Ruta válida.
   - `>`: Mejor ruta seleccionada para ser instalada en la tabla de rutas IP.
3. Observa el atributo `Path` en las rutas recibidas (por ejemplo, hacia `1.1.1.1` a través de ISP-A verás la cadena `65100 65200 i`, mientras que a través de ISP-B verás únicamente `65200 i`).
4. Realiza un `ping` desde R1-EDGE hacia `8.8.8.8` y `1.1.1.1` con origen en la Loopback0 corporativa:
   ```cisco
   R1-EDGE# ping 8.8.8.8 source loopback0
   R1-EDGE# ping 1.1.1.1 source loopback0
   ```

## Verificación

- `show ip bgp summary` en R1-EDGE, ISP-A e ISP-B confirmando que las sesiones eBGP están en estado Established.
- `show ip bgp` en R1-EDGE validando la presencia de las rutas 8.8.8.8 y 1.1.1.1 y del prefijo propio 198.18.1.0/24.
- `show ip bgp` en ISP-A e ISP-B confirmando que han aprendido la red corporativa 198.18.1.0/24 a través del AS 65001.
- `show ip route bgp` en R1-EDGE comprobando que las mejores rutas BGP han sido promovidas a la tabla de enrutamiento IP.

## Preguntas de repaso

1. **¿Qué diferencia principal existe entre eBGP y iBGP respecto al TTL y la distancia administrativa?**
   *eBGP establece vecindad entre distintos Sistemas Autónomos con TTL=1 por defecto y Distancia Administrativa 20, mientras que iBGP opera dentro del mismo AS con AD 200.*
2. **¿Por qué BGP exige que el prefijo anunciado con `network ... mask ...` exista previamente en la tabla de enrutamiento IP con esa máscara exacta?**
   *Porque BGP no descubre redes directamente por interfaz como OSPF o EIGRP; la sentencia `network` solo origina en BGP prefijos que ya figuran exactamente en la RIB local.*
3. **¿Cómo previene eBGP los bucles de enrutamiento entre Sistemas Autónomos?**
   *Cada router BGP inspecciona el atributo `AS-Path` de las actualizaciones entrantes y descarta cualquier prefijo que ya contenga su propio número de AS.*
4. **En `show ip bgp`, ¿qué indica un número entero en la columna `State/PfxRcd`?**
   *Significa que la sesión TCP/BGP alcanzó el estado `Established` y muestra la cantidad de prefijos recibidos de ese vecino.*
