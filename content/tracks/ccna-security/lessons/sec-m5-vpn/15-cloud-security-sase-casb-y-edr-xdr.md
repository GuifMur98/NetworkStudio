---
title: "Seguridad en la Nube, Arquitectura SASE, CASB, CNAPP y Telemetría EDR/XDR"
order: 15
duration: 45
objectives:
  - "Delimitar la responsabilidad compartida entre el cliente y el proveedor en modelos IaaS, PaaS y SaaS."
  - "Diseñar controles de borde en la nube mediante SASE/SSE, seguridad DNS (Cisco Umbrella), CASB multi-tenant y CNAPP/CSPM."
  - "Diferenciar las capacidades de detección y respuesta de EDR/XDR frente al antivirus clásico basado en firmas."
examTopics: ["SCOR 3.1", "SCOR 5.1", "SY0-701 3.2"]
lab: "sec-33-seguridad-email-web-y-hardening-tls"
quiz:
  - q: "En un despliegue SaaS (por ejemplo Microsoft 365 o Salesforce), ¿qué capas siguen siendo responsabilidad directa del cliente?"
    options:
      - "Los datos almacenados, la gestión de identidades/cuentas, MFA, permisos de compartición y la postura de los endpoints clientes"
      - "El parcheo del hipervisor y la seguridad física del centro de datos"
      - "El mantenimiento del cableado eléctrico y los switches Top-of-Rack del proveedor"
      - "La actualización del kernel Linux subyacente de la plataforma SaaS"
    answer: 0
    explain: "En SaaS el proveedor gestiona infraestructura, sistema operativo y aplicación, pero el cliente gobierna sus datos, identidades (IAM/MFA), permisos de compartición y dispositivos finales."
  - q: "¿Cómo logra un CASB en modo proxy restringir el acceso a un servicio SaaS corporativo impidiendo que el usuario inicie sesión con su cuenta personal desde un equipo de la empresa?"
    options:
      - "Mediante control multi-tenant (Tenant Restrictions) inyectando cabeceras HTTP específicas durante la inspección TLS para autorizar únicamente el ID de tenant corporativo"
      - "Bloqueando por completo el protocolo DNS UDP/53 en toda la LAN"
      - "Cambiando la dirección MAC del portátil del empleado"
      - "Deshabilitando IPv6 en el switch de acceso"
    answer: 0
    explain: "Los proxies CASB/SWG interceptan la autenticación HTTPS e inyectan cabeceras como Restrict-Access-To-Tenants, forzando al proveedor SaaS a rechazar cuentas personales."
  - q: "¿Cuál es la principal diferencia entre CSPM y CWPP dentro de una plataforma unificada CNAPP?"
    options:
      - "CSPM audita configuraciones erróneas en la nube (buckets públicos, IAM permisivo, grupos de seguridad abiertos), mientras que CWPP protege en tiempo de ejecución las cargas de trabajo (VMs, contenedores y serverless)"
      - "CSPM sustituye al protocolo BGP y CWPP cifra enlaces Ethernet L2"
      - "CSPM solo analiza archivos PDF adjuntos por correo"
      - "CWPP únicamente configura reglas SPF y DMARC"
    answer: 0
    explain: "CNAPP combina Cloud Security Posture Management (postura y cumplimiento del plano cloud) con Cloud Workload Protection Platform (vulnerabilidades de imágenes, runtime y detección en hosts/contenedores)."
  - q: "¿Qué ventaja decisiva ofrece un agente EDR/XDR frente a un antivirus tradicional basado en firmas?"
    options:
      - "Registra telemetría continua de procesos, memoria, red y scripts (incluidos ataques sin archivos o LOLBins), correlaciona eventos entre múltiples dominios (XDR) y permite aislar el host comprometido de forma remota"
      - "Únicamente compara hashes MD5 de archivos ejecutables guardados en disco cada noche"
      - "Elimina la necesidad de aplicar actualizaciones al sistema operativo"
      - "Opera exclusivamente dentro del router de borde sin instalar telemetría en los endpoints"
    answer: 0
    explain: "Los atacantes modernos abusan de herramientas legítimas (PowerShell, bash, curl) sin escribir malware binario en disco; EDR monitoriza árboles de ejecución y comportamientos, mientras XDR correlaciona esa señal con red, correo e identidad."
---

## Para qué sirve este tema

Con trabajo híbrido, aplicaciones **SaaS** e infraestructura distribuida en **AWS, Azure y GCP**, concentrar todo el tráfico hacia un datacenter central mediante VPN (*hairpinning*) degrada la latencia y deja ciegos los flujos directos hacia Internet. Las arquitecturas **SASE/SSE**, la seguridad en **capa DNS**, los brokers **CASB**, el gobierno **CNAPP/CSPM** y la telemetría **EDR/XDR** aplican control directamente sobre el usuario, la identidad y la carga de trabajo sin depender del perímetro físico clásico.

## Modelo de Responsabilidad Compartida en la Nube

Contratar servicios *cloud* cambia quién opera la infraestructura, pero nunca transfiere la propiedad del riesgo de los datos:

| Capa Tecnológica | On-Premises | IaaS (EC2 / Azure VM) | PaaS (App Service / RDS) | SaaS (M365 / Salesforce) |
| :--- | :--- | :--- | :--- | :--- |
| **Datos, clasificación y DLP** | Cliente | Cliente | Cliente | **Cliente** |
| **Identidades, IAM, MFA y roles** | Cliente | Cliente | Cliente | **Cliente** |
| **Red virtual / Security Groups** | Cliente | **Cliente** | Compartido | Proveedor |
| **Sistema operativo y parches** | Cliente | **Cliente** | Proveedor | Proveedor |
| **Runtime y middleware** | Cliente | Cliente | **Proveedor** | Proveedor |
| **Hipervisor y seguridad física** | Cliente | **Proveedor** | **Proveedor** | **Proveedor** |

Casi todas las brechas cloud surgen en configuraciones bajo control del cliente: buckets públicos, llaves IAM sin MFA o puertos `22`/`3389` abiertos a `0.0.0.0/0`.

## Arquitectura SASE, Seguridad DNS (Cisco Umbrella) y CASB

**SASE (*Secure Access Service Edge*)** converge **SD-WAN** con la pila de seguridad en la nube **SSE (*Security Service Edge*)**:

```text
[Usuario Remoto / Sucursal] ---> [PoP SASE Cercano]
                                    |-- DNS Security (Cisco Umbrella): bloqueo previo a TCP/TLS
                                    |-- SWG + TLS Inspection: filtrado HTTP/S y antivirus
                                    |-- CASB: Shadow IT, Tenant Restrictions y DLP SaaS
                                    |-- ZTNA: acceso por aplicación (reemplaza VPN amplia)
                                    '-- FWaaS: control L3-L7 saliente consistente
```

### Seguridad DNS con Cisco Umbrella

Antes de abrir cualquier socket TCP o sesión TLS, el endpoint resuelve el dominio. **Cisco Umbrella** actúa como resolvedor recursivo seguro respaldado por **Cisco Talos**: detiene dominios **C2**, *phishing* y **DGA** devolviendo un *sinkhole* en milisegundos, y redirige dominios de riesgo ambiguo hacia un **Proxy Inteligente** para inspección selectiva. El uso de **DoT (*DNS over TLS*)** o **DoH** impide eludir estas políticas:

```bash
dig +short A portal.corp.local @10.40.10.10
openssl s_client -connect 1.1.1.1:853 -brief </dev/null
```

### CASB (*Cloud Access Security Broker*) y Control Multi-Tenant

Un **CASB** gobierna el uso de aplicaciones SaaS mediante dos modos complementarios: **Out-of-Band (API)** para auditar repositorios corporativos autorizados, clasificar contenido y revocar enlaces públicos mediante **DLP**, e **Inline (Proxy)** para descubrir **Shadow IT** a partir del tráfico de navegación e imponer **Tenant Restrictions**. Al inyectar cabeceras específicas en peticiones de inicio de sesión durante la inspección TLS, se bloquea el acceso hacia cuentas personales desde equipos corporativos:

```http
GET /common/oauth2/v2.0/authorize HTTP/1.1
Host: login.microsoftonline.com
Restrict-Access-To-Tenants: miempresa.onmicrosoft.com
Restrict-Access-Context: 8f2d1a00-4b3c-4c1a-9a00-112233445566
```

## CNAPP, CSPM y Telemetría EDR/XDR

Las plataformas **CNAPP (*Cloud-Native Application Protection Platform*)** unifican **CSPM** (auditoría continua de desvíos de configuración en APIs de AWS, Azure o GCP, como almacenamiento público, cifrado deshabilitado, ausencia de MFA o políticas IAM demasiado amplias) y **CWPP** (escaneo de vulnerabilidades en imágenes de contenedores durante CI/CD, verificación de firmas y monitoreo de *syscalls* en tiempo de ejecución sobre nodos Kubernetes o funciones *serverless*). Por ejemplo, una política de bucket S3 endurecida rechaza cargas HTTP en texto claro cuando falta cifrado de transporte TLS:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "DenyUnencryptedS3Uploads",
    "Effect": "Deny",
    "Principal": "*",
    "Action": "s3:PutObject",
    "Resource": "arn:aws:s3:::corp-backups-prod/*",
    "Condition": { "Bool": { "aws:SecureTransport": "false" } }
  }]
}
```

En el extremo del usuario y servidor, el antivirus clásico por firmas es insuficiente frente a técnicas *fileless* y **LOLBins** (`powershell`, `bash`, `curl`, `python3`). **EDR** y **XDR** capturan telemetría continua de procesos y red:

| Capacidad | Antivirus Clásico (EPP) | EDR (*Endpoint Detection & Response*) | XDR (*Extended Detection & Response*) |
| :--- | :--- | :--- | :--- |
| **Detección** | Firmas estáticas (`MD5`/`SHA-256`) | Árboles de procesos, memoria, scripts y comportamiento | Correlación cruzada: endpoint + red + email + identidad + cloud |
| **Visibilidad** | Alerta aislada en disco | Grabación histórica de líneas de comando y sockets | Línea temporal unificada del ataque completo |
| **Respuesta** | Cuarentena de archivo | Aislamiento remoto de red, bloqueo de proceso y shell forense | Orquestación automática: aislar host + revocar IAM + bloquear IP en NGFW |

El análisis conductual equivalente en Linux inspecciona jerarquías padre-hijo y sockets activos para descubrir *shells* inversas:

```bash
ps -eo pid,ppid,user,lstart,args --forest | grep -E "sshd|bash|python|nc|curl"
sudo ss -tunap state established
```

## Errores comunes

- **Suponer que usar SaaS/IaaS traslada la responsabilidad de datos e IAM al proveedor:** Un almacenamiento cloud sin cifrado o público sigue siendo fallo exclusivo del cliente.
- **Implementar CASB solo por API sin proxy ni control DNS:** El modo API no detecta *Shadow IT* ni fugas hacia cuentas SaaS personales externas.
- **Permitir consultas DNS UDP/TCP 53 o DoH arbitrarias hacia Internet:** Si el firewall permite DNS directo, los endpoints evaden Cisco Umbrella fácilmente.
- **Confiar en antivirus por firmas sobre servidores Linux/Windows críticos:** Los ataques con credenciales legítimas y LOLBins no generan binarios maliciosos en disco; requieren **EDR/XDR**.

## Checklist antes de avanzar

- [ ] Delimito las responsabilidades del cliente y proveedor en **IaaS**, **PaaS** y **SaaS**.
- [ ] Explico cómo **SASE/SSE** integra **Cisco Umbrella (DNS)**, **SWG**, **CASB** y **ZTNA**.
- [ ] Comprendo **Tenant Restrictions** en CASB y los roles de **CSPM/CWPP** dentro de **CNAPP**.
- [ ] Diferencio detección estática por firmas de la telemetría conductual **EDR** y correlación **XDR**.
