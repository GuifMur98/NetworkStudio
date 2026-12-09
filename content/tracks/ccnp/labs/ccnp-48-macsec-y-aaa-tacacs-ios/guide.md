# Seguridad L2/Gestión: AAA TACACS+, RBAC Views y Hardening Switch

## Objetivos
- Configura vistas RBAC de CLI en Cisco IOS, autenticación AAA con fallback local y SSHv2 cifrado.
- Configurar, verificar y validar por CLI los resultados exigidos (Intermedio · ~40 min).
- Recursos recomendados en GNS3: **2 GB RAM (2x vios-l2)**.

## Topología
**SW-CORE1** (`vios-l2`), **SW-ACC1** (`vios-l2`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| SW-CORE1 | `Vlan10` | `10.88.0.1/24` | — |
| SW-ACC1 | `Vlan10` | `10.88.0.2/24` | — |

## Tareas
1. Habilitar 'aaa new-model' con método login 'group tacacs+ local'.
2. Crear vista RBAC 'OPS-NOC' en SW-CORE1 permitiendo show ip interface y show vlan.
3. Aplicar 'transport input ssh' e 'ip ssh version 2' sobre VTY.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **SW-CORE1**: `show parser view all` *(50 pts)*
- **SW-CORE1**: `show ip ssh` *(50 pts)*

## Preguntas de repaso
1. **¿Por qué se incluye `local` al final de `aaa authentication login default group tacacs+ local`?**  
   Funciona como método de respaldo (fallback): el switch solo consultará la base de usuarios locales si ningún servidor TACACS+ responde (error de red o timeout), nunca si TACACS+ rechaza explícitamente una contraseña incorrecta.
2. **¿En qué se diferencia TACACS+ de RADIUS para administración de dispositivos de red?**  
   TACACS+ utiliza TCP/49, cifra todo el cuerpo del paquete y separa Authentication, Authorization y Accounting (permitiendo autorizar cada comando CLI individualmente), mientras RADIUS usa UDP, cifra solo la contraseña y combina autenticación y autorización.
3. **¿Qué función cumple `parser view OPS-NOC` en un switch de acceso o distribución?**  
   Restringe a los operadores del NOC a ejecutar únicamente comandos de lectura (`show ip interface`, `show vlan`), mitigando errores humanos o modificaciones no autorizadas en la configuración.
