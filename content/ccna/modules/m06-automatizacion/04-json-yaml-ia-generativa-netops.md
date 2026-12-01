---
title: "Serialización JSON/YAML/XML, Terraform e IA Generativa en NetOps"
order: 4
duration: 45
objectives:
  - "Interpretar estructuras de datos en formato JSON, YAML y XML aplicadas a respuestas de APIs Cisco RESTCONF y Catalyst Center (Topic 6.5)."
  - "Comprender el rol de herramientas declarativas de Infraestructura como Código como Terraform frente a Ansible."
  - "Explicar el impacto de la Inteligencia Artificial (generativa y predictiva) y Machine Learning en operaciones de red (Topic 6.6 en CCNA 200-301 v1.1)."
examTopics: ["6.5", "6.6", "6.7"]
quiz:
  - q: "En formato JSON (JavaScript Object Notation), ¿qué símbolos delimitan un objeto (pares clave-valor) y un arreglo (lista ordenada de elementos) respectivamente?"
    options:
      - "Llaves { } para objetos y corchetes [ ] para arreglos."
      - "Corchetes [ ] para objetos y llaves { } para arreglos."
      - "Paréntesis ( ) para objetos y comillas angulares < > para arreglos."
      - "Guiones - para objetos y dos puntos : para arreglos."
    answer: 0
    explain: "En JSON, { \"hostname\": \"R1\" } representa un objeto clave-valor y [ \"Gi0/0\", \"Gi0/1\" ] representa una lista o arreglo."
  - q: "Según el temario oficial Cisco CCNA 200-301 v1.1 (Topic 6.6), ¿cuál es la diferencia entre IA Predictiva (Machine Learning) e IA Generativa aplicada a NetOps?"
    options:
      - "La IA Predictiva detecta anomalías, pronostica congestión o fallos analizando telemetría histórica; la IA Generativa crea configuraciones, scripts Ansible/Python o explicaciones técnicas en lenguaje natural."
      - "La IA Generativa reemplaza físicamente el protocolo BGP en los routers."
      - "La IA Predictiva únicamente sirve para generar contraseñas Wi-Fi."
      - "No existe ninguna diferencia operativa en automatización."
    answer: 0
    explain: "Cisco RRM/AI Network Analytics usa ML predictivo para detectar degradación RF o anomalías DHCP antes de que afecten usuarios; los LLMs de IA generativa aceleran la redacción de playbooks, ACLs y análisis de logs."
  - q: "¿Qué formato de serialización utiliza indentación estricta mediante espacios y soporta comentarios con '#' siendo el estándar en playbooks de Ansible?"
    options:
      - "YAML (YAML Ain't Markup Language)"
      - "JSON"
      - "XML"
      - "ASN.1"
    answer: 0
    explain: "YAML es altamente legible para humanos, usa espacios para jerarquías (nunca tabuladores) y es el formato nativo de Ansible y Kubernetes."
  - q: "¿Qué herramienta de código abierto desarrollada por HashiCorp se especializa en aprovisionar infraestructura Cloud y redes SDN mediante archivos declarativos '.tf' y archivo de estado?"
    options:
      - "Terraform"
      - "PuTTY"
      - "Wireshark"
      - "SNMPv2c"
    answer: 0
    explain: "Terraform sigue un enfoque declarativo e idempotente para crear y mantener VPCs, firewalls, balanceadores y políticas SDN manteniendo un estado ('terraform.tfstate')."
---

## Para qué sirve este tema

La actualización oficial **CCNA 200-301 v1.1** incorporó el uso de **Terraform** y la aplicación práctica de **Inteligencia Artificial y Machine Learning en operaciones de red (AIOps / NetOps)** junto al dominio de JSON/YAML para automatización moderna.

## 1. Comparativa de Formatos de Serialización: JSON vs YAML vs XML

Las APIs modernas (**RESTCONF**, **Cisco Catalyst Center**, **Meraki**, **ACI**) intercambian configuraciones estructuradas en lugar de texto CLI desordenado:

```json
{
  "ietf-interfaces:interface": {
    "name": "GigabitEthernet0/0",
    "description": "Uplink_Core",
    "enabled": true,
    "ietf-ip:ipv4": {
      "address": [
        { "ip": "10.0.12.1", "netmask": "255.255.255.252" }
      ]
    }
  }
}
```

| Formato | Sintaxis | Comentarios | Uso Principal en Redes |
| :--- | :--- | :--- | :--- |
| **JSON** | `{}` objetos, `[]` arrays, comillas dobles | No nativos | Respuestas de APIs **REST / RESTCONF**, Postman |
| **YAML** | Indentación por espacios, listas con `-` | Sí (`#`) | Playbooks de **Ansible**, pipelines CI/CD |
| **XML** | Etiquetas `<tag>valor</tag>` | Sí (`<!-- -->`) | Protocolo **NETCONF** sobre SSH (puerto `830`) |

## 2. IA Predictiva vs IA Generativa en Operaciones de Red (Topic 6.6)

1. **Machine Learning / IA Predictiva (AIOps)**:
   - Establece líneas base (*baselines*) dinámicas de latencia, tráfico DHCP, tasa de fallos de onboarding inalámbrico y utilización de enlaces.
   - Genera alertas proactivas antes de que ocurra una caída (*Predictive Analytics*) y sugiere causas raíz automatizadas (*Root Cause Analysis*).
2. **IA Generativa (LLMs en NetOps)**:
   - Traduce intenciones en lenguaje natural a plantillas **YAML de Ansible**, scripts **Python Netmiko**, expresiones regex o configuraciones Cisco IOS/FortiOS.
   - Resume miles de líneas de Syslog o trazas `debug` para acelerar el MTTR (*Mean Time To Resolution*).
   - **Precaución crítica**: Toda configuración generada por IA debe pasar por **validación humana y entorno de laboratorio (ej. GNS3)** antes de aplicarse en producción para evitar alucinaciones de sintaxis o brechas de seguridad.
