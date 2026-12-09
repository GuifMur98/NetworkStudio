---
title: "Gestión de Riesgo (GRC), Métricas CVSS v3.1 y Taxonomía OWASP Top 10"
order: 13
duration: 45
objectives:
  - "Diferenciar los pilares de Gobernanza, Riesgo y Cumplimiento (GRC) y aplicar el análisis cuantitativo mediante SLE, ARO y ALE."
  - "Interpretar cadenas de vector base CVSS v3.1 para priorizar la remediación de vulnerabilidades según su impacto real."
  - "Mapear vulnerabilidades críticas de OWASP Top 10 (A01, A02, A03 y A10) hacia controles técnicos WAF e IPS."
examTopics: ["SY0-701 5.1", "SCOR 1.2"]
lab: "sec-34-incident-response-siem-y-auditd"
quiz:
  - q: "Si una base de datos corporativa está valorada en $120,000 USD (AV), una brecha expone el 40% de su valor (EF = 0.40) y se estima que ocurre una vez cada 2 años (ARO = 0.5), ¿cuál es el ALE?"
    options:
      - "$24,000 USD anuales"
      - "$48,000 USD anuales"
      - "$60,000 USD anuales"
      - "$12,000 USD anuales"
    answer: 0
    explain: "Primero se calcula SLE = AV * EF = 120,000 * 0.40 = $48,000. Luego ALE = SLE * ARO = 48,000 * 0.5 = $24,000 anuales."
  - q: "En un vector base CVSS v3.1, ¿qué significa el segmento 'AV:N/AC:L/PR:N/UI:N/S:C'?"
    options:
      - "Explotable remotamente por red, baja complejidad, sin privilegios ni interacción de usuario y con cambio de alcance (Scope Changed)"
      - "Exige acceso físico local, privilegios de administrador y confirmación explícita del usuario"
      - "Solo afecta a redes privadas RFC 1918 y mantiene el impacto contenido en el mismo componente"
      - "Requiere autenticación multifactor previa y solo altera la disponibilidad temporalmente"
    answer: 0
    explain: "AV:N (Network), AC:L (Low complexity), PR:N (No privileges required), UI:N (No user interaction) y S:C (Changed scope) describen vulnerabilidades críticas con impacto transversal."
  - q: "¿Qué categoría de OWASP Top 10:2021 describe un fallo donde una aplicación web obtiene recursos de una URL controlada por el atacante sin validar el destino, exponiendo endpoints internos o metadatos cloud?"
    options:
      - "A10:2021 Server-Side Request Forgery (SSRF)"
      - "A02:2021 Cryptographic Failures"
      - "A01:2021 Broken Access Control"
      - "A03:2021 Injection"
    answer: 0
    explain: "SSRF ocurre cuando el servidor realiza peticiones HTTP/TCP hacia destinos manipulados por el usuario, permitiendo consultar servicios internos o metadatos como 169.254.169.254."
  - q: "¿Cuál es la diferencia principal entre un WAF y un IPS de red tradicional al mitigar OWASP Top 10?"
    options:
      - "El WAF opera como proxy inverso de capa 7 comprendiendo sesiones HTTP, cabeceras, JSON, cookies y parámetros; el IPS inspecciona paquetes L3-L7 en flujo sin reconstruir siempre la lógica de aplicación completa"
      - "El WAF solo bloquea puertos UDP y el IPS únicamente cifra tráfico TLS"
      - "El IPS reemplaza por completo la validación de autorización en el código fuente"
      - "El WAF opera exclusivamente en Capa 2 mediante tablas MAC"
    answer: 0
    explain: "Un WAF analiza el contexto completo HTTP/HTTPS (descifrado TLS, cuerpos JSON/form-data y reglas OWASP CRS), mientras el IPS complementa bloqueando exploits de red y firmas de protocolo en tránsito."
---

## Para qué sirve este tema

La ciberseguridad empresarial consiste en reducir el riesgo de negocio de manera medible y justificable. Sin un marco de **GRC (Gobernanza, Riesgo y Cumplimiento)**, los equipos técnicos carecen de criterios objetivos para decidir si invertir en un WAF, segmentar una DMZ o aceptar temporalmente una vulnerabilidad heredada. Combinar el cálculo financiero del riesgo (**SLE/ALE**), la puntuación estandarizada **CVSS v3.1** y la taxonomía **OWASP Top 10** permite traducir fallos técnicos en decisiones de arquitectura defendibles y reglas concretas sobre **WAF**, **IPS** y routers de borde.

## Pilares GRC y Evaluación Cuantitativa del Riesgo

El modelo **GRC** integra tres dimensiones complementarias:

- **Gobernanza:** Define roles (propietario del dato, custodio, CISO) y la jerarquía documental: **políticas** (mandatos obligatorios), **estándares** (líneas base técnicas como TLS 1.2/1.3), **procedimientos** (pasos operativos) y **guías** (recomendaciones).
- **Gestión de Riesgos:** Evalúa activos, amenazas y vulnerabilidades para decidir entre **mitigar** (controles técnicos), **transferir** (ciberseguro), **aceptar** (aprobación formal cuando mitigar cuesta más que el daño) o **evitar** (retirar el servicio).
- **Cumplimiento:** Demuestra conformidad ante marcos como **PCI-DSS**, **ISO/IEC 27001**, **HIPAA**, **GDPR** o **NIST CSF 2.0**.

El análisis **cuantitativo** expresa cada escenario en dinero anual mediante estas fórmulas:

```text
SLE (Single Loss Expectancy)     = AV (Asset Value) × EF (Exposure Factor)
ALE (Annualized Loss Expectancy) = SLE × ARO (Annualized Rate of Occurrence)
CBA (Cost-Benefit Analysis)      = ALE_antes - ALE_después - ACS (Annualized Cost of Safeguard)
```

| Métrica | Significado | Ejemplo en Portal E-Commerce | Resultado |
| :--- | :--- | :--- | :--- |
| **AV** | Valor total del activo | Base de datos y pasarela web | `$200,000` |
| **EF** | Porcentaje de pérdida por incidente | Fuga de registros y caída de 48h | `0.35` (35%) |
| **SLE** | Pérdida esperada por ocurrencia (`AV × EF`) | `$200,000 × 0.35` | `$70,000` |
| **ARO** | Frecuencia anual estimada | 1 brecha severa cada 4 años | `0.25` |
| **ALE** | Pérdida anualizada esperada (`SLE × ARO`) | `$70,000 × 0.25` | `$17,500/año` |

Si un WAF cuesta `$6,000/año` (`ACS`) y reduce el `ARO` de `0.25` a `0.02` (`ALE_después = $1,400`), el beneficio neto es `CBA = $17,500 - $1,400 - $6,000 = +$10,100/año`, justificando la inversión.

## Métricas CVSS v3.1: Anatomía del Vector Base

**CVSS v3.1** clasifica vulnerabilidades entre `0.0` y `10.0` usando tres grupos: **Base** (propiedades intrínsecas), **Temporal** (madurez del exploit y disponibilidad de parches) y **Environmental** (criticidad específica del activo en tu topología).

```text
CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:N
```

- **Explotabilidad:** `AV` (*Attack Vector*: `N` red, `A` adyacente, `L` local, `P` físico); `AC` (*Attack Complexity*: `L` baja, `H` alta); `PR` (*Privileges Required*: `N` ninguno, `L` usuario, `H` admin); `UI` (*User Interaction*: `N` ninguna, `R` requerida).
- **Alcance (`S`, *Scope*):** `U` (*Unchanged*) si el daño permanece en el módulo vulnerable; `C` (*Changed*) si salta a otro componente (por ejemplo, usar SSRF para leer credenciales IAM del hipervisor).
- **Impacto:** `C` (Confidencialidad), `I` (Integridad) y `A` (Disponibilidad), evaluados como `N` (None), `L` (Low) o `H` (High).

En operaciones, una vulnerabilidad `CVSS 9.8` aislada tras un firewall sin ruta externa puede priorizarse después de una `CVSS 7.5` en la DMZ con explotación activa en Internet.

## Taxonomía OWASP Top 10 y Mapeo a Controles WAF / IPS

**OWASP Top 10:2021** agrupa los riesgos críticos de aplicaciones web y APIs. Aunque la solución definitiva reside en corregir el código, el **WAF** y el **IPS** proporcionan *virtual patching* inmediato:

| Categoría OWASP | Vector de Ataque | Contramedida en Código | Control en WAF / IPS |
| :--- | :--- | :--- | :--- |
| **A01:2021 Broken Access Control** | Manipulación de IDs (**IDOR**), *path traversal* (`../`), salto de roles | Validación de permisos por objeto en backend (*deny by default*) | Reglas WAF anti-traversal, bloqueo de verbos HTTP (`PUT`/`DELETE`), validación JWT |
| **A02:2021 Cryptographic Failures** | HTTP plano, TLS 1.0/1.1 débil, hashes MD5 sin salt, secretos expuestos | TLS 1.2/1.3 con AEAD (`AES-GCM`), Argon2id, gestión en Vault/KMS | Terminación TLS endurecida en WAF/proxy con HSTS y bloqueo de cifrados débiles |
| **A03:2021 Injection** | SQLi (`' OR 1=1--`), Command Injection, XSS reflejado/almacenado | Consultas parametrizadas (*Prepared Statements*), escape de salida | Reglas **OWASP CRS** en WAF + firmas IPS Snort/FTD de capa 7 |
| **A10:2021 SSRF** | El servidor consulta URLs arbitrarias hacia `169.254.169.254` o puertos internos | Listas blancas de dominios/esquemas, deshabilitar redirecciones, IMDSv2 | Reglas WAF bloqueando IPs RFC 1918/link-local en parámetros + ACLs de egreso |

En un WAF **ModSecurity** sobre Nginx, las reglas de bloqueo activo mitigan inyección SQL (`A03`) y SSRF (`A10`) antes de alcanzar la aplicación:

```nginx
# /etc/modsecurity/custom-owasp-rules.conf
SecRuleEngine On

SecRule ARGS "@rx (?i)(\bunion\b.*\bselect\b|\bor\b\s+1=1\b|;\s*drop\s+table)" \
  "id:100101,phase:2,deny,status:403,log,msg:'OWASP A03 SQL Injection attempt',tag:'OWASP_A03'"

SecRule ARGS "@rx (?i)^https?://(169\.254\.169\.254|127\.0\.0\.1|localhost|10\.|192\.168\.)" \
  "id:100110,phase:2,deny,status:403,log,msg:'OWASP A10 SSRF internal target blocked',tag:'OWASP_A10'"
```

En paralelo, el router o firewall de la DMZ restringe las conexiones salientes del servidor web para impedir que un SSRF alcance redes internas o metadatos cloud:

```cisco
ip access-list extended DMZ-WEB-EGRESS
 deny   ip host 10.40.10.20 host 169.254.169.254 log
 deny   ip host 10.40.10.20 10.0.0.0 0.255.255.255 log
 permit tcp host 10.40.10.20 host 10.50.30.15 eq 5432
 deny   ip any any log
```

Para auditar eventos bloqueados en consola Linux:

```bash
sudo grep -E "OWASP_A03|OWASP_A10" /var/log/modsec_audit.log | tail -n 20
```

## Errores comunes

- **Confundir `SLE` con `ALE` en informes financieros:** Reportar el costo de un único incidente (`SLE`) como gasto anual sin multiplicarlo por `ARO` distorsiona el cálculo de `CBA`.
- **Priorizar únicamente por puntuación Base CVSS v3.1:** Ignorar exposición de red y métricas ambientales deja expuestos activos de la DMZ.
- **Mantener el WAF en `DetectionOnly`:** Por temor a falsos positivos, muchos equipos nunca activan `SecRuleEngine On` y los ataques `A03`/`A10` pasan sin bloqueo.
- **Delegar `A01 Broken Access Control` al WAF:** Un WAF desconoce los permisos entre usuarios; la autorización por recurso debe validarse en el backend.

## Checklist antes de avanzar

- [ ] Diferencio políticas, estándares, procedimientos y guías dentro de un programa GRC.
- [ ] Calculo `SLE = AV × EF`, `ALE = SLE × ARO` y `CBA` para justificar controles técnicos.
- [ ] Interpreto vectores Base `CVSS:3.1` (`AV`, `AC`, `PR`, `UI`, `S`, `C/I/A`).
- [ ] Relaciono `A01`, `A02`, `A03` y `A10` de OWASP Top 10 con reglas WAF, TLS endurecido y ACLs de egreso.
