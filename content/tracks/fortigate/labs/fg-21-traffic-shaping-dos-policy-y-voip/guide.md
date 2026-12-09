# FortiGate QoS & DoS: Shared/Per-IP Shapers y Protección SYN Flood

## Objetivos
- Aplica límites de ancho de banda con Shared y Per-IP Shapers mediante `traffic-shaping-policy` y habilita una `DoS-policy` contra ráfagas TCP SYN en WAN.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~35 min).
- Recursos recomendados en GNS3: **2 – 3 GB RAM**.

## Topología
**FGT1** (`fortigate`), **ISP-R1** (`vios-l3`), **PC1** (`vpcs`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FGT1 | `port1` | `10.0.50.2/30` | — |
| FGT1 | `port2` | `192.168.50.1/24` | — |
| ISP-R1 | `Gi0/0` | `10.0.50.1/30` | — |
| PC1 | `eth0` | `192.168.50.10/24` | 192.168.50.1 |

## Tareas
1. Crea un Shared Shaper `SHAPER-VOIP` con 2048 kbps garantizados y prioridad `high`.
2. Crea un Per-IP Shaper `PER-IP-5M` limitando a 5000 kbps por cliente.
3. Asocia ambos shapers en una `traffic-shaping-policy` aplicada a tráfico desde `port2` hacia `port1`.
4. Configura una `firewall DoS-policy` en `port1` bloqueando `tcp_syn_flood` cuando supere 200 sesiones.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **FGT1**: `show firewall shaper traffic-shaper SHAPER-VOIP` *(30 pts)*
- **FGT1**: `show firewall shaper per-ip-shaper PER-IP-5M` *(30 pts)*
- **FGT1**: `show firewall DoS-policy` *(40 pts)*

## Preguntas de repaso

- **¿Cuál es la diferencia fundamental entre un *Shared Shaper* (`SHAPER-VOIP`) y un *Per-IP Shaper* (`PER-IP-5M`)?**
  Un *Shared Shaper* garantiza o limita un ancho de banda agregado compartido por todas las sesiones que coinciden con la política (ideal para reservar 2048 kbps con prioridad `high` a VoIP), mientras que un *Per-IP Shaper* aplica un techo individual de 5000 kbps por cada dirección IP de cliente evitando que un único host sature el enlace.
- **¿Qué ventaja tiene usar `config firewall shaping-policy` frente a aplicar shapers directamente en `config firewall policy` en FortiOS 7.x?**
  Las *traffic-shaping policies* desacoplan el control de QoS de las reglas de seguridad, permitiendo clasificar y priorizar tráfico según dirección, aplicación o servicio después de que la política de firewall ha aceptado la sesión.
- **¿Por qué las políticas `DoS-policy` se aplican sobre la interfaz de entrada (`port1`) antes del procesamiento completo de sesión?**
  Porque el objetivo de una `DoS-policy` es mitigar inundaciones volumétricas o de estado (como `tcp_syn_flood` > 200 sesiones) en el plano de entrada antes de que agoten la tabla de sesiones y CPU del firewall.
- **¿Qué precaución debe tomarse al fijar el umbral (`threshold 200`) y la acción `block` en una `DoS-policy`?**
  Conviene ejecutar primero la anomalía en modo `monitor` para observar las tasas legítimas de tráfico pico en producción y evitar falsos positivos que bloqueen clientes o servidores legítimos.
