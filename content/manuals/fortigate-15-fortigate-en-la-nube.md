---
title: "FortiGate 15 · FortiGate en la Nube (AWS, Azure, GCP y Conectores SDN)"
order: 24
category: "Fortinet FortiGate"
description: "Despliegue de FortiGate-VM en nubes públicas (AWS/Azure/GCP): conectores SDN dinámicos, objetos de dirección basados en etiquetas Cloud y alta disponibilidad Cloud."
readTimeMinutes: 45
---

# Manual Técnico: FortiGate en la Nube Pública (AWS, Azure, GCP y SDN)

Migrar aplicaciones corporativas hacia **Amazon Web Services (AWS)**, **Microsoft Azure** o **Google Cloud Platform (GCP)** no elimina la necesidad de contar con seguridad perimetral y segmentación profunda de capa 7. Aunque los proveedores de nube ofrecen controles nativos básicos (*Security Groups*, *Network ACLs* o *NSGs*), estos operan fundamentalmente como filtros L3/L4 sin estado de aplicación ni capacidad para realizar prevención de intrusiones (**IPS**), inspección profunda **SSL/TLS**, filtrado web saliente, control granular de aplicaciones o terminación **SD-WAN / ADVPN** unificada con las oficinas físicas.

Desplegar **FortiGate-VM** en la nube pública permite extender exactamente el mismo plano operativo de **FortiOS**, las mismas firmas FortiGuard y la administración centralizada desde **FortiManager** y **FortiAnalyzer** hacia arquitecturas elásticas *multi-cloud*. Sin embargo, la infraestructura virtual definida por software (SDN) de AWS, Azure y GCP impone reglas de red radicalmente distintas a las de un centro de datos físico tradicional: no existe multicast/broadcast L2, las direcciones IP cambian por autoescalado cada pocos minutos y la alta disponibilidad depende de llamadas a APIs REST o balanceadores nativos de nube.

---

## 1. Arquitectura Cloud Hub-and-Spoke y Transit Inspection

![FortiGate-VM en Cloud Público AWS/Azure: Transit Inspection Hub HA y SDN Connectors](/illustrations/manuals/fortigate-15-fortigate-en-la-nube.svg)

El patrón de referencia en producción empresarial consiste en consolidar las instancias **FortiGate-VM** dentro de una **Security / Inspection VPC** (en AWS) o **Hub VNet** (en Azure), evitando instalar firewalls aislados dentro de cada subred de aplicación (*Spoke*). Todo el tráfico se dirige hacia este núcleo centralizado mediante las tablas de enrutamiento del **AWS Transit Gateway (TGW)** o **Azure Virtual WAN / UDRs**:

1. **Inspección Norte-Sur (Egress & Ingress):**
   - **Salida (*Egress*):** Las subredes privadas de los *Spokes* envían su ruta por defecto (`0.0.0.0/0`) hacia el clúster FortiGate-VM, donde se aplica NAT saliente, Web Filtering, DNS Filtering y control de exfiltración de datos antes de salir a Internet por el *Internet Gateway (IGW)*.
   - **Entrada (*Ingress*):** Para publicar cargas web/API detrás de balanceadores en la nube, **AWS Gateway Load Balancer (GWLB)** encapsula el tráfico mediante **GENEVE (UDP/6081)** hacia un grupo autoescalable de FortiGate-VM manteniendo simetría de flujo sin necesidad de SNAT que oculte la IP real del cliente. En Azure, **Azure Standard Load Balancer (External/Internal)** cumple una función equivalente con puertos de sondeo de salud (*Health Probes*).
2. **Inspección Este-Oeste (Inter-VPC / Inter-VNet):** El tráfico entre entornos de *Desarrollo*, *Datos* y *Producción* jamás se enruta directamente entre Spokes; el Transit Gateway o Hub VNet obliga a atravesar los FortiGates para inspeccionar protocolos internos (SMB, SQL, HTTP interno) con firmas **IPS** y frenar movimientos laterales ante compromiso de una instancia.
3. **Conectividad Híbrida SD-WAN:** Los FortiGate-VM terminan túneles **IPsec / ADVPN** sobre Internet público, **AWS Direct Connect** o **Azure ExpressRoute**, integrando las nubes públicas como nodos nativos del tejido SD-WAN corporativo.

---

## 2. Diferencias Críticas: Appliance Físico vs FortiGate-VM en la Nube

| Dimensión Arquitectónica | FortiGate Físico (On-Premise) | FortiGate-VM (AWS / Azure / GCP) |
| :--- | :--- | :--- |
| **Alta Disponibilidad (HA)** | Protocolo **FGCP** nativo sobre capa 2 (tramas `0x8890`/`0x8891` y paquetes **GARP**) | **Sin broadcast/multicast L2 en Cloud:** HA usa **llamadas API REST** (`sdn-connector`) para reasignar IPs Elásticas / Route Tables (A-P), o balanceadores **GWLB / Azure LB** (A-A escalable) |
| **Aceleración de Paquetes** | Silicio dedicado **NP6 / NP7** y **CP8 / CP9** | **SR-IOV / DPDK / AWS ENA / Azure Accelerated Networking** distribuidos sobre vCPUs asignadas a la VM |
| **Licenciamiento** | Compra de hardware + contratos anuales | **BYOL** (*Bring Your Own License* anual/perpetua), **PAYG** (*Pay-As-You-Go* por hora en Marketplace) o **FortiFlex** (consumo elástico basado en puntos por vCPU y servicios activos) |
| **Comportamiento de Hipervisor** | Conmutación directa L2/L3 en puertos | Requiere deshabilitar **Source/Destination Check** en AWS ENI y habilitar **IP Forwarding** en Azure NIC para que el hipervisor permita enrutar tráfico de terceros |
| **Identidad de Objetivos** | Subredes estáticas y VLANs fijas | Instancias efímeras en *Auto Scaling Groups* o nodos Kubernetes identificados dinámicamente mediante **Etiquetas (`Tags`)** |

---

## 3. Conectores SDN y Objetos de Dirección Dinámicos

En entornos elásticos de nube, crear políticas basadas en direcciones IP estáticas resulta inviable: cuando un grupo de autoescalado reemplaza tres servidores web de aplicación, sus IPs privadas cambian en segundos. Los **SDN Connectors** resuelven este desafío permitiendo que FortiOS consulte periódicamente la API de control del proveedor Cloud (AWS EC2/EKS, Azure ARM/AKS, GCP Compute, VMware NSX-T o Kubernetes) usando identidades de máquina nativas (**IAM Role** en AWS o **Managed Identity** en Azure, eliminando contraseñas o *Access Keys* estáticas almacenadas en texto dentro de la configuración).

### Configuración Completa en CLI: Conector SDN AWS + Objeto Dinámico por Tag + HA API

```fortigate
# =========================================================================
# 1. CONECTOR SDN HACIA AWS USANDO IAM ROLE DE LA INSTANCIA EC2
# =========================================================================
config system sdn-connector
    edit "AWS_PROD_SDN"
        set type aws
        set use-metadata-iam enable
        set region "us-east-1"
        set update-interval 60
        # En arquitecturas HA Active-Passive basadas en API, aquí también se mapean
        # nic / route-table para que el Primary tome las rutas al ocurrir failover:
        config nic
            edit "port1"
                config ip
                    edit "EIP_PUBLICA_INGRESS"
                        set public-ip "54.210.45.88"
                        set private-ip "10.0.1.10"
                    next
                end
            next
        end
        config route-table
            edit "rtb-0a1b2c3d4e5f67890"
                config route
                    edit "0.0.0.0/0"
                        set next-hop "eni-0123456789abcdef0"
                    next
                end
            next
        end
    next
end

# =========================================================================
# 2. OBJETOS DINÁMICOS DE FIREWALL BASADOS EN TAGS DE LA NUBE
# =========================================================================
config firewall address
    edit "DYN_AWS_WEB_PROD"
        set type dynamic
        set sdn "AWS_PROD_SDN"
        set filter "Tag.Environment=Production&Tag.Role=WebFrontend"
    next
    edit "DYN_AWS_DB_PROD"
        set type dynamic
        set sdn "AWS_PROD_SDN"
        set filter "Tag.Environment=Production&Tag.Role=Database"
    next
end

# =========================================================================
# 3. POLÍTICA ESTE-OESTE PROTEGIENDO CARGAS AUTOESCALABLES
# =========================================================================
config firewall policy
    edit 100
        set name "INSPECT_WEB_TO_DB_CLOUD"
        set srcintf "port2"
        set dstintf "port2"
        set action accept
        set srcaddr "DYN_AWS_WEB_PROD"
        set dstaddr "DYN_AWS_DB_PROD"
        set schedule "always"
        set service "MYSQL" "POSTGRESQL"
        set utm-status enable
        set ips-sensor "IPS_CLOUD_SERVERS"
        set logtraffic all
    next
end
```

### Arquitectura HA en Nube: API-Driven (Active-Passive) vs Load Balancer (Active-Active)

En la nube pública no existe Ethernet multicast/broadcast L2 para que dos FortiGates intercambien tramas `0x8890` y anuncien una MAC virtual con GARP. Por ello existen dos modelos oficiales de HA:

1. **HA FGCP Unicast + Llamadas API (`FGCP-over-Unicast`):** Se configura `set unicast-hb enable` y `set unicast-hb-peerip <IP_Privada_Heartbeat_Peer>` en `config system ha`. Cuando el Primary falla, el Secondary asume el control y **invoca la API de AWS/Azure** a través de `sdn-connector` para mover la IP Elástica (EIP) y actualizar las tablas de rutas (*Route Tables*) de la VPC hacia su propia interfaz ENI. El tiempo de failover depende de la latencia de la API del proveedor Cloud (típicamente **5 a 15 segundos**).
2. **HA Detrás de Balanceadores Cloud (AWS GWLB / Azure Standard LB):** Dos o más FortiGate-VM operan de forma independiente (o sincronizados mediante **FGSP — *FortiGate Session Life Support Protocol*** sobre TCP/703 o UDP) recibiendo flujos distribuidos por el balanceador de nube mediante encapsulación GENEVE (AWS) o hash L4 (Azure). Este modelo escala horizontalmente y ofrece failover en **1 a 3 segundos** (dependiente únicamente del intervalo del *Health Probe* del balanceador).

| Modelo HA Cloud | Mecanismo de Sincronización | Tiempo de Failover | Escalabilidad | Caso de Uso Ideal |
| :--- | :--- | :---: | :--- | :--- |
| **FGCP Unicast + API SDN (Active-Passive)** | Heartbeat Unicast L3 + reasignación de EIP / Route Table vía API REST | **5 – 15 s** | Máximo 2 nodos (1 activo, 1 pasivo) | Entornos tradicionales con túneles IPsec/SD-WAN que requieren una única IP pública fija sin balanceadores adicionales |
| **AWS GWLB + FGSP (Active-Active)** | Encapsulación **GENEVE (UDP/6081)** simétrica + sincronización de sesiones **FGSP** | **1 – 3 s** | Horizontal con *Auto Scaling Group* (2 a N nodos) | Inspección masiva Norte-Sur y Este-Oeste multi-VPC con alta elasticidad y preservación nativa de IP origen |
| **Azure Standard LB + FGSP (Active-Active)** | Balanceador externo/interno Azure con *Health Probes* TCP/8008 + **FGSP** | **1 – 3 s** | 2 o más instancias en *Availability Zones* distintas | Hub VNet / Virtual WAN en Microsoft Azure con tráfico mixto hacia Internet y ExpressRoute |

---

## 4. Verificación Operativa y Diagnóstico Cloud en CLI

```fortigate
# 1. Consultar estado de conectividad API de los demonios SDN (AWS / Azure / GCP)
FGT-AWS-HUB # diagnose test application awsd 1
sdn-connector: AWS_PROD_SDN
  status: connected (IAM Metadata Role OK)
  last update: 14 seconds ago
  instances discovered: 18
  route-table update status: success

# Comandos equivalentes para Azure y Google Cloud:
# diagnose test application azured 1
# diagnose test application gcpd 1

# 2. Listar exactamente qué IPs resolvió dinámicamente cada objeto Tag
FGT-AWS-HUB # diagnose firewall dynamic list
List all dynamic addresses:
DYN_AWS_WEB_PROD (ID 41):
        10.10.20.14
        10.10.20.89
        10.10.21.42
DYN_AWS_DB_PROD (ID 42):
        10.10.30.15

# 3. Verificar estado HA Unicast en Cloud y sincronización FGSP/FGCP
FGT-AWS-HUB # get system ha status
HA Health Status: OK
Model: FortiGate-VM64-AWS
Mode: HA A-P
...
# Ver estadísticas de llamadas API realizadas durante failover HA
FGT-AWS-HUB # diagnose debug application awsd -1

# 4. Comprobar drivers virtuales de alto rendimiento (ENA / mlx5 / SR-IOV) y MTU
FGT-AWS-HUB # get system interface physical
```

---

## 5. Escenario Práctico Resuelto: Tráfico Bloqueado en Tránsito VPC y Objetos SDN Vacíos

**Contexto:** Un arquitecto despliega un par de FortiGate-VM en una VPC de inspección en AWS conectada al *Transit Gateway*. Aunque los túneles y rutas en AWS apuntan a la ENI interna (`port2`) del firewall y la política de firewall permite el tráfico, ningún paquete de las instancias de aplicación logra llegar a Internet y el objeto dinámico `DYN_AWS_WEB_PROD` aparece con `0` direcciones IPs en FortiOS.

**Paso 1 — Diagnóstico de tránsito en hipervisor vs firewall:** Al ejecutar `diagnose sniffer packet port2 'host 10.10.20.14' 4 10 l` mientras la instancia `10.10.20.14` hace `curl`, **no aparece ningún paquete** entrando en `port2` del FortiGate, a pesar de que el *VPC Flow Log* del TGW muestra el paquete enviado hacia esa interfaz.

**Paso 2 — Diagnóstico del conector SDN:** Al ejecutar `diagnose test application awsd 1`, aparece el error `Error: 403 UnauthorizedOperation (ec2:DescribeInstances)`.

**Paso 3 — Corrección de ambos problemas estructurales:**
1. **Source/Destination Check en AWS ENI:** Por defecto, AWS habilita *Source/Dest Check* en toda interfaz de red virtual (ENI), lo que hace que el hipervisor de AWS descarte cualquier paquete cuya IP origen o destino no pertenezca directamente a la ENI del firewall. Al deshabilitar **Source/Dest Check** en todas las ENIs de datos (`port1`, `port2`) del FortiGate-VM en la consola de AWS (o en Azure habilitar **IP Forwarding** en cada NIC virtual), el tráfico comenzó a llegar de inmediato a `port2` en el sniffer.
2. **Permisos IAM Role y salida API:** Se adjuntó al IAM Role de la instancia EC2 una política con permisos mínimos (`ec2:DescribeInstances`, `ec2:DescribeTags`, `ec2:DescribeRouteTables`, y permisos de reasignación si usa HA API) y se verificó que `port1` tuviera ruta HTTPS saliente hacia el endpoint regional `ec2.us-east-1.amazonaws.com` (o un *VPC Interface Endpoint* privado). Tras ejecutar `diagnose test application awsd 1`, las IPs de los servidores web aparecieron pobladas en `diagnose firewall dynamic list`.

---

## Errores Comunes y Troubleshooting en Producción

1. **El hipervisor Cloud descarta tráfico en tránsito silenciosamente:** Olvidar deshabilitar **Source/Destination Check** en AWS ENIs (o no activar **IP Forwarding** en Azure NICs / GCP `can-ip-forward`) impide por completo que FortiGate actúe como router o firewall entre subredes.
2. **Flujo asimétrico detrás de Balanceadores Load Balancer sin GENEVE:** Si colocas dos FortiGate-VM en paralelo detrás de un Azure Standard LB o AWS NLB tradicional, el tráfico de salida de un servidor interno puede volver por el nodo contrario al que recibió la petición entrante. Usa **AWS GWLB (GENEVE)**, activa **SNAT** en las políticas de entrada (si no necesitas conservar IP real del cliente) o configura **FGSP** para compartir la tabla de sesiones entre ambos firewalls.
3. **Sondeo de salud (*Health Probe*) de Azure/AWS marca FortiGate como *Unhealthy*:** Los balanceadores de nube verifican salud enviando sondas TCP o HTTP (por ejemplo, TCP/8008) desde una IP especial reservada (`168.63.129.16` en Azure). Asegúrate de configurar `probe-response` en la interfaz o permitir esa IP de sonda en políticas locales/interfaz; de lo contrario, el balanceador retirará el firewall del pool y cortará todo el tráfico.
4. **Objeto dinámico SDN vacío (`0` IPs):** Faltan permisos IAM de lectura de etiquetas, la región configurada en `set region` no coincide con donde residen las VMs, o el firewall carece de conectividad DNS/HTTPS hacia las APIs públicas del proveedor Cloud.
5. **MTU fragmentado en túneles GENEVE (GWLB) o IPsec sobre Cloud:** La encapsulación GENEVE añade cabecera extra; asegúrate de ajustar el tamaño máximo de segmento TCP (`set tcp-mss`) o habilitar soporte de *Jumbo Frames* (MTU 8500/9001 en interfaces internas AWS cuando aplique) para evitar descartes silenciosos de paquetes TLS grandes.

---

## Checklist de Dominio y Verificación Rápida

- [ ] **Source/Destination Check deshabilitado** (AWS) o **IP Forwarding habilitado** (Azure/GCP) en todas las interfaces de red de datos del FortiGate-VM.
- [ ] Conectores SDN autenticados mediante **IAM Role / Managed Identity** sin credenciales estáticas ni secretos en texto claro.
- [ ] Validado con `diagnose test application awsd 1` (o `azured`/`gcpd`) y `diagnose firewall dynamic list` que los objetos por Tag resuelven las IPs esperadas.
- [ ] Diseño HA alineado con la plataforma Cloud: **FGCP Unicast + API** (con permisos de escritura sobre EIP/Route Tables) o **Active-Active detrás de GWLB/Azure LB + FGSP**.
- [ ] Sondas de salud del balanceador Cloud (`Health Probes`) configuradas, permitidas en el firewall y probadas simulando la detención de un nodo.
- [ ] Licenciamiento **BYOL / PAYG / FortiFlex** validado con `get system status` y conectividad activa hacia FortiGuard.
