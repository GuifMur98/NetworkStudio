---
title: "FortiGate 15 · FortiGate en la Nube (AWS, Azure, GCP y Conectores SDN)"
order: 24
category: "Fortinet FortiGate"
description: "Despliegue de FortiGate-VM en nubes públicas (AWS/Azure/GCP): conectores SDN dinámicos, objetos de dirección basados en etiquetas Cloud y alta disponibilidad Cloud."
readTimeMinutes: 25
---

# Manual Técnico: FortiGate en la Nube (Public Cloud)

## 1. Arquitectura de Seguridad Cloud con FortiGate-VM

En entornos de nube pública (AWS VPC, Microsoft Azure VNet, Google Cloud VPC), **FortiGate-VM** protege el tráfico Norte-Sur (Internet ↔ Cloud), Este-Oeste (entre subredes/VNets) e híbrido (Datacenter On-Premise ↔ Cloud vía IPsec/ExpressRoute/Direct Connect).

### Diferencias Clave respecto a Appliances Físicos:
- No existen broadcasts Ethernet de capa 2 ni FGCP multicast nativo en la nube pública: la alta disponibilidad Active-Passive en AWS/Azure se realiza mediante **API Calls** (moviendo rutas en el Route Table de AWS/Azure o reasignando IPs elásticas/Load Balancers en segundos).
- Los procesadores NPU/SPU físicos se reemplazan por **SR-IOV / DPDK** sobre interfaces virtuales de alto rendimiento.

---

## 2. Conectores SDN Dinámicos (Dynamic Address Objects)

En lugar de mantener IPs estáticas de máquinas virtuales efímeras en Kubernetes o Auto-Scaling Groups, FortiOS consulta continuamente las APIs de AWS, Azure, GCP o VMware NSX mediante **SDN Connectors** para resolver etiquetas (`Tags`) en IPs reales:

```fortigate
config system sdn-connector
    edit "AWS_PROD_CONNECTOR"
        set type aws
        set use-metadata-iam enable
        set update-interval 60
    next
end

config firewall address
    edit "AWS_TAG_WEB_SERVERS"
        set type dynamic
        set sdn "AWS_PROD_CONNECTOR"
        set filter "Tag.Environment=Production"
    next
end
```

---

## 3. Patrón Hub-and-Spoke (Transit VPC / VNet)

1. Un clúster de FortiGate-VM en una **Hub VPC / Transit VNet** centraliza toda la inspección UTM (IPS, Web Filtering, SSL Inspection).
2. Todas las **Spoke VPCs / VNets** de aplicaciones apuntan su ruta por defecto (`0.0.0.0/0`) hacia el Gateway Load Balancer o Load Balancer Interno de los FortiGates.
3. Todo el tráfico inter-VPC y de salida a Internet queda auditado bajo una política centralizada.

---

## 4. Comandos de Verificación SDN en CLI

```fortigate
# Estado del conector Cloud y últimas IPs resueltas por etiquetas
diagnose test application awsd 1
diagnose firewall dynamic list
```
