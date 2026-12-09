# FlexVPN IKEv2 DVTI Site-to-Site en Cisco CSR1000v

## Objetivos
- Implementa VPN basada en IKEv2 con FlexVPN Virtual-Template dinámico entre un Hub CSR1000v y un Spoke IOSv.
- Configurar, verificar y validar por CLI los resultados exigidos (Experto · ~50 min).
- Recursos recomendados en GNS3: **5 GB RAM (cisco-csr1000v + vios-l3)**.

## Topología
**HUB-CSR** (`cisco-csr1000v`), **SPOKE-R1** (`vios-l3`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| HUB-CSR | `Gi1 / Virtual-Template1` | `203.0.113.1/30 / 172.20.0.1/24` | — |
| SPOKE-R1 | `Gi0/0 / Tunnel0` | `203.0.113.2/30 / 172.20.0.2/24` | — |

## Tareas
1. Configurar crypto ikev2 keyring KEY-FLEX, ikev2 profile PROF-FLEX e ipsec profile IPSEC-FLEX en HUB-CSR.
2. Crear interface Virtual-Template1 type tunnel en HUB-CSR.
3. Levantar Tunnel0 mode ipsec ipv4 en SPOKE-R1 apuntando a 203.0.113.1.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **HUB-CSR**: `show crypto ikev2 sa` *(60 pts)*
- **HUB-CSR**: `show running-config interface Virtual-Template1` *(40 pts)*

## Preguntas de repaso
1. **¿Qué ventaja ofrece FlexVPN con `Virtual-Template` dinámico (DVTI) frente a túneles estáticos o crypto maps?**  
   Permite que el Hub instancie dinámicamente una interfaz `Virtual-Access` por cada Spoke autenticado vía IKEv2, heredando políticas de enrutamiento, QoS y ACL por sesión sin preconfigurar un túnel estático por sede.
2. **¿Por qué FlexVPN utiliza IKEv2 en lugar de IKEv1?**  
   IKEv2 reduce la negociación inicial a cuatro mensajes, soporta autenticación asimétrica (por ejemplo EAP o certificados en un extremo y PSK en otro), integra detección nativa de peers muertos y permite configuración modular de túneles.
3. **¿Qué función cumple `tunnel mode ipsec ipv4` en el Spoke frente a GRE sobre IPsec?**  
   Encapsula directamente los paquetes IP dentro de IPsec ESP (VTI nativo), eliminando la cabecera GRE de 4 bytes y permitiendo correr protocolos de enrutamiento dinámico directamente sobre la interfaz virtual.
