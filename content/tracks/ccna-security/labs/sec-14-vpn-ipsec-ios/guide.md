# VPN IPsec sitio a sitio entre routers Cisco IOS

## Objetivos

- Configurar IKE Fase 1 (`crypto isakmp policy 10`) en `R1` y `R2` utilizando AES-256, SHA-256, autenticación por clave precompartida (`pre-share`) y grupo Diffie-Hellman 14.
- Definir la clave precompartida (`crypto isakmp key`) apuntando a la IP pública del par remoto en cada extremo.
- Configurar la Fase 2 de IPsec creando el `transform-set TS-CORP` con cifrado `esp-aes 256` e integridad `esp-sha256-hmac`, y definir la Crypto ACL del tráfico interesante.
- Asociar el `crypto map CMAP-VPN` a las interfaces WAN `Gi0/0` de `R1` y `R2` y validar el túnel con tráfico entre `PC1` y `PC2`.

## Topología

Dos routers de borde se conectan por su interfaz WAN para interconectar de forma cifrada dos redes LAN corporativas:

- **Equipos**: `R1` (`vios-l3`), `R2` (`vios-l3`), `PC1` (`vpcs`) y `PC2` (`vpcs`).
- **Enlaces**:
  - `R1` (`Gi0/0`, puerto `0`) ↔ `R2` (`Gi0/0`, puerto `0`)
  - `R1` (`Gi0/1`, puerto `1`) ↔ `PC1` (`Ethernet0`, puerto `0`)
  - `R2` (`Gi0/1`, puerto `1`) ↔ `PC2` (`Ethernet0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Gi0/0 (WAN)` | `198.51.100.1/30` | `198.51.100.2` |
| `R1` | `Gi0/1 (LAN)` | `10.1.0.1/24` | `—` |
| `R2` | `Gi0/0 (WAN)` | `198.51.100.2/30` | `198.51.100.1` |
| `R2` | `Gi0/1 (LAN)` | `10.2.0.1/24` | `—` |
| `PC1` / `PC2` | `Ethernet0` | `10.1.0.10/24` / `10.2.0.10/24` | `10.1.0.1` / `10.2.0.1` |

## Tareas

1. Configura las interfaces WAN/LAN y rutas por defecto en `R1` y `R2`, junto con el `crypto isakmp policy 10` (`encr aes 256`, `hash sha256`, `authentication pre-share`, `group 14`) en ambos routers.
2. Define la clave precompartida (`crypto isakmp key`) en `R1` apuntando a `198.51.100.2` y en `R2` apuntando a `198.51.100.1`.
3. Crea el conjunto de transformación `crypto ipsec transform-set TS-CORP esp-aes 256 esp-sha256-hmac` y la Crypto ACL simétrica (`10.1.0.0/24` ↔ `10.2.0.0/24`) en ambos equipos.
4. Crea e implementa `crypto map CMAP-VPN 10 ipsec-isakmp` sobre la interfaz WAN `Gi0/0` tanto en `R1` como en `R2`, y genera tráfico desde `PC1` hacia `PC2` para levantar las SAs.

## Verificación

Ejecuta los siguientes comandos en `R1` (y sus equivalentes en `R2`) tras generar tráfico entre las sedes:

- En `R1`: `show crypto isakmp policy` (debe confirmar algoritmo `AES`, tamaño `256` y método `pre-shared`).
- En `R1`: `show crypto map` (debe mostrar `CMAP-VPN` aplicado en `Gi0/0` hacia el peer `198.51.100.2`).

## Preguntas de repaso

1. **¿Qué función cumple la Crypto ACL en una VPN IPsec basada en `crypto map`?**
   Define el "tráfico interesante" que dispara la negociación del túnel IPsec y determina qué subredes deben cifrarse al salir por la interfaz WAN.
2. **¿Por qué las Crypto ACL de `R1` y `R2` deben ser exactamente simétricas (especulares)?**
   Porque durante IKE Fase 2 (Quick Mode) ambos extremos intercambian sus *proxy IDs* (subred origen/destino); si las máscaras o redes no son el reflejo exacto del otro lado, la negociación de Fase 2 falla.
3. **¿Qué puertos y protocolos de transporte deben permitirse en una ACL WAN si hay un firewall delante del peer IPsec?**
   `UDP 500` (ISAKMP/IKE), `UDP 4500` (NAT-Traversal si existe NAT en el camino) y el protocolo IP `50` (ESP).
4. **¿Qué diferencia hay entre `show crypto isakmp sa` y `show crypto ipsec sa`?**
   `show crypto isakmp sa` verifica la asociación de seguridad de control de Fase 1 (`QM_IDLE`), mientras que `show crypto ipsec sa` muestra los contadores de paquetes cifrados/descifrados (`pkts encaps`/`pkts decaps`) de Fase 2.
