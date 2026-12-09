# FortiGate: VPN IPsec sitio a sitio cifrado

## Objetivos

- Configurar las interfaces WAN (`port1`) y LAN internas (`port2`) en ambos firewalls FortiGate (`FGT-HQ` y `FGT-BR`).
- Implementar un túnel IPsec *Route-Based* mediante `config vpn ipsec phase1-interface` llamado `S2S-SEC` entre `203.0.113.1` y `203.0.113.2` con cifrado robusto (`aes256-sha256`).
- Definir los selectores de red en `phase2-interface` para interconectar las subredes corporativas `10.1.0.0/24` y `10.2.0.0/24`.
- Crear las rutas estáticas apuntando a la interfaz virtual del túnel (`S2S-SEC`) y las políticas bidireccionales de firewall sin NAT, verificando luego la configuración de Fase 1 en ambos extremos.

## Topología

Dos appliances FortiGate se enlazan directamente por su interfaz WAN (`port1`) para establecer un túnel IPsec cifrado entre la sede central y la sucursal:

- **Equipos**: `FGT-HQ` (`fortigate`) y `FGT-BR` (`fortigate`).
- **Enlaces**:
  - `FGT-HQ` (`port1`, puerto `0`) ↔ `FGT-BR` (`port1`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT-HQ` | `port1` *(WAN)* | `203.0.113.1/30` | `203.0.113.2` |
| `FGT-HQ` | `port2` *(LAN HQ)* | `10.1.0.1/24` | `—` |
| `FGT-BR` | `port1` *(WAN)* | `203.0.113.2/30` | `203.0.113.1` |
| `FGT-BR` | `port2` *(LAN Sucursal)* | `10.2.0.1/24` | `—` |

## Tareas

1. En `FGT-HQ` y `FGT-BR`, configura `port1` con sus IPs públicas (`203.0.113.1/30` y `203.0.113.2/30`) y `port2` con sus redes LAN (`10.1.0.1/24` y `10.2.0.1/24`), y crea el túnel `phase1-interface "S2S-SEC"` apuntando al gateway remoto correspondiente con propuesta `aes256-sha256` y la misma `psksecret`.
2. Configura `phase2-interface` asociándolo a `S2S-SEC` con los selectores de subred locales y remotos (`10.1.0.0/24` ↔ `10.2.0.0/24`), añade las rutas estáticas hacia el túnel y crea las políticas de firewall entrante y saliente (sin NAT).

## Verificación

Ejecuta el comando de inspección de Fase 1 en ambos equipos FortiGate:

- En `FGT-HQ`: `show vpn ipsec phase1-interface` (debe confirmar `S2S-SEC` y `remote-gw 203.0.113.2`).
- En `FGT-BR`: `show vpn ipsec phase1-interface` (debe confirmar `S2S-SEC` y `remote-gw 203.0.113.1`).

## Preguntas de repaso

1. **¿Qué ventaja tiene una VPN IPsec *Route-Based* (`phase1-interface`) frente a una *Policy-Based* en FortiGate?**
   En modo *Route-Based*, FortiOS crea una interfaz lógica virtual (`S2S-SEC`), lo que permite usar enrutamiento estático o dinámico (OSPF/BGP) sobre el túnel, simplificar múltiples subredes y aplicar políticas estándar de firewall.
2. **¿Por qué nunca debe usarse `des-sha1` en un túnel IPsec moderno de producción?**
   Porque DES utiliza claves de 56 bits fácilmente quebrantables por fuerza bruta y SHA-1 presenta colisiones conocidas; siempre deben preferirse algoritmos robustos como `aes256-sha256` y grupos Diffie-Hellman `14` o superiores.
3. **¿Por qué se deshabilita `set nat enable` en las políticas de firewall que cruzan un túnel VPN Site-to-Site corporativo?**
   Para conservar el direccionamiento IP privado original de cada sede (`10.1.0.x` y `10.2.0.x`) y coincidir exactamente con los selectores de Fase 2 sin ocultar los hosts detrás de la IP de interfaz.
4. **¿Qué comando de diagnóstico en FortiGate muestra en tiempo real si el túnel está levantado y cuántos paquetes cifra?**
   `diagnose vpn tunnel list` o `get vpn ipsec tunnel summary`, que exhiben el estado de las SAs de Fase 1/Fase 2 y los contadores de bytes/paquetes encapsulados.
