---
title: "APIs REST, codificación de datos (JSON, XML, YAML) y Postman"
order: 2
duration: 45
objectives:
  - "Comprender los principios arquitectónicos de las APIs RESTful (Stateless, Client-Server, CRUD)."
  - "Dominar los verbos HTTP principales (GET, POST, PUT, PATCH, DELETE) y códigos de estado HTTP."
  - "Interpretar, validar y estructurar datos en formatos JSON, XML y YAML, y probar llamadas con Postman."
examTopics: ["6.4", "6.5"]
lab: "lab-49-restconf-ansible-ios-xe"
quiz:
  - q: "¿Cuál es el método o verbo HTTP utilizado para consultar y solicitar información a una API REST sin alterar el estado del recurso en el servidor?"
    options:
      - "GET"
      - "POST"
      - "PUT"
      - "DELETE"
    answer: 0
    explain: "El verbo GET es de solo lectura (seguro e idempotente) y se utiliza exclusivamente para recuperar datos de un recurso existente."
  - q: "¿Cuál es la diferencia principal entre los verbos HTTP PUT y PATCH al actualizar un recurso en una API REST?"
    options:
      - "PUT reemplaza el recurso completo con el nuevo contenido; PATCH modifica únicamente los campos específicos indicados."
      - "PUT es solo para borrar y PATCH para crear."
      - "PATCH requiere XML y PUT requiere JSON."
      - "PUT solo funciona en servidores Windows."
    answer: 0
    explain: "PUT realiza un reemplazo integral del recurso (si falta un campo, se borra o se resetea a nulo). PATCH realiza una actualización parcial modificando solo los atributos enviados."
  - q: "¿Qué código de estado HTTP devuelve un servidor cuando la petición fue procesada con éxito y se creó un nuevo recurso en la base de datos?"
    options:
      - "201 Created"
      - "200 OK"
      - "404 Not Found"
      - "500 Internal Server Error"
    answer: 0
    explain: "201 Created indica que la solicitud tuvo éxito y provocó la creación de un nuevo recurso (comúnmente tras un método POST)."
  - q: "En la sintaxis JSON, ¿qué símbolo se utiliza para delimitar una lista ordenada de elementos (Array o Arreglo)?"
    options:
      - "Corchetes [ ]"
      - "Llaves { }"
      - "Paréntesis ( )"
      - "Signos de menor y mayor < >"
    answer: 0
    explain: "En JSON, los objetos (colecciones de pares clave-valor) se encierran entre llaves { } y los arreglos o listas ordenadas se encierran entre corchetes [ ]."
---

## Para qué sirve este tema

En la era moderna de la automatización de redes, los ingenieros de red ya no interactúan únicamente con la línea de comandos (CLI) de texto negro y verde. La comunicación entre herramientas de software, controladores SDN (Cisco DNA Center, Meraki, SD-WAN) y routers se realiza mediante **APIs (Application Programming Interfaces)** basadas en la arquitectura web **REST**. Saber cómo consumir una API REST, interpretar respuestas en **JSON** y realizar pruebas con **Postman** es una habilidad obligatoria evaluada en el CCNA 200-301.

## ¿Qué es una API REST?

Una **API REST (Representational State Transfer)** es un estilo arquitectónico que aprovecha los estándares del protocolo **HTTP/HTTPS** para permitir la comunicación entre aplicaciones a través de la red:

- **Client-Server**: Separación estricta entre la interfaz de usuario/cliente y el almacenamiento de datos/servidor.
- **Stateless (Sin Estado)**: Cada solicitud HTTP que envía el cliente debe contener toda la información necesaria para que el servidor la entienda (incluyendo cabeceras de autenticación). El servidor no almacena sesiones en memoria entre peticiones.
- **Direccionamiento URI**: Cada entidad o dato en la red se identifica mediante una dirección web única (*Uniform Resource Identifier - URI*), por ejemplo:
  `https://dnacenter.empresa.com/dna/intent/api/v1/network-device`

## Verbos HTTP y Operaciones CRUD

| Operación CRUD en Base de Datos | Verbo HTTP REST | Propósito | ¿Es Idempotente? |
|---|---|---|---|
| **Create (Crear)** | **POST** | Crea un nuevo recurso (ej. crear una nueva VLAN). | No |
| **Read (Leer)** | **GET** | Consulta y recupera un recurso sin modificarlo. | **Sí** |
| **Update (Actualizar Todo)** | **PUT** | Reemplaza completamente un recurso existente por el nuevo payload enviado. | **Sí** |
| **Update (Actualizar Parcial)** | **PATCH** | Modifica únicamente los atributos específicos indicados (ej. cambiar solo la IP). | No necesariamente |
| **Delete (Eliminar)** | **DELETE** | Elimina permanentemente el recurso del sistema. | **Sí** |

> **Concepto clave: Idempotencia**: Una operación es idempotente si ejecutarla una sola vez produce exactamente el mismo resultado en el servidor que ejecutarla diez veces consecutivas. `GET`, `PUT` y `DELETE` son idempotentes; `POST` no lo es (ejecutar diez POST crea diez elementos duplicados).

## Códigos de Estado HTTP Fundamentales

- **2xx (Éxito)**:
  - `200 OK`: Petición exitosa estándar (típica en GET o PUT).
  - `201 Created`: Recurso creado exitosamente (típica en POST).
  - `204 No Content`: Petición exitosa pero la respuesta no tiene cuerpo (típica en DELETE).
- **3xx (Redirección)**:
  - `301 Moved Permanently`: La URL del recurso cambió permanentemente.
- **4xx (Errores del Cliente)**:
  - `400 Bad Request`: Error de sintaxis en el JSON enviado o parámetros inválidos.
  - `401 Unauthorized`: Falta autenticación o el token/credencial es inválido.
  - `403 Forbidden`: Autenticado correctamente, pero el usuario no tiene permisos suficientes.
  - `404 Not Found`: El recurso o endpoint no existe en el servidor.
- **5xx (Errores del Servidor)**:
  - `500 Internal Server Error`: Fallo interno no controlado en la aplicación o base de datos.
  - `503 Service Unavailable`: Servidor sobrecargado o en mantenimiento.

## Formatos de Serialización de Datos: JSON, XML y YAML

### 1. JSON (JavaScript Object Notation) - El Estándar de la Industria
Es un formato ligero, fácil de leer por humanos y ultrarrápido de procesar por computadoras.
- **Objetos**: Pares clave-valor encerrados entre `{ }`. Las claves **siempre** van entre comillas dobles `"clave"`.
- **Arreglos (Arrays)**: Listas ordenadas encerradas entre `[ ]`.
- **Tipos de datos**: String (`"texto"`), Number (`100`), Boolean (`true`/`false`), Null (`null`).

```json
{
  "hostname": "R1-CORE",
  "interfaces": [
    {
      "name": "GigabitEthernet0/0/0",
      "ip_address": "192.168.1.1",
      "mask": "255.255.255.0",
      "enabled": true
    },
    {
      "name": "GigabitEthernet0/0/1",
      "ip_address": "10.0.0.1",
      "mask": "255.255.255.252",
      "enabled": false
    }
  ],
  "ospf_process": 1
}
```

### 2. XML (Extensible Markup Language)
Utiliza etiquetas de apertura y cierre similares a HTML (`<tag>valor</tag>`). Es más pesado y verboso. Se utiliza en protocolos como NETCONF y SOAP.

```xml
<device>
  <hostname>R1-CORE</hostname>
  <interfaces>
    <interface>
      <name>GigabitEthernet0/0/0</name>
      <enabled>true</enabled>
    </interface>
  </interfaces>
</device>
```

### 3. YAML (YAML Ain't Markup Language)
Diseñado para máxima legibilidad humana. Elimina corchetes y llaves, basando su jerarquía estrictamente en la **indentación de espacios en blanco** (no admite tabuladores). Es el formato predilecto de **Ansible Playbooks**, Docker Compose y Kubernetes.

```yaml
---
hostname: R1-CORE
interfaces:
  - name: GigabitEthernet0/0/0
    ip_address: 192.168.1.1
    enabled: true
  - name: GigabitEthernet0/0/1
    ip_address: 10.0.0.1
    enabled: false
ospf_process: 1
```

## Uso de Postman para Interactuar con APIs

**Postman** es la herramienta gráfica líder mundial para explorar, probar y depurar APIs REST:
1. **Configuración de la URL**: Seleccionar el método (GET, POST...) e ingresar la URL del endpoint.
2. **Headers (Cabeceras)**:
   - `Content-Type: application/json` (Indica al servidor que el cuerpo de la petición va en JSON).
   - `Accept: application/json` (Indica qué formato de respuesta espera recibir el cliente).
   - `Authorization: Bearer <token>` (Envía el token JWT obtenido tras autenticarse).
3. **Body (Cuerpo)**: En solicitudes POST o PUT, se selecciona `raw` -> `JSON` y se escribe el payload con los datos a crear o modificar.

## Errores comunes

- **Usar comillas simples o sin comillas en JSON**: En JSON estándar, tanto las claves como los valores de texto **deben** estar encerrados obligatoriamente entre comillas dobles `"clave": "valor"`. Usar `'clave'` o comas finales sobrantes provoca error `400 Bad Request`.
- **Usar tabulaciones en archivos YAML**: El analizador de YAML rechaza de forma estricta los caracteres de tabulación (`	`). Solo deben usarse espacios en blanco para la indentación (típicamente 2 espacios).

## Checklist antes de avanzar

- [ ] Comprendo los principios de las APIs REST (Stateless, Client-Server, URIs).
- [ ] Domino los verbos HTTP: GET (leer), POST (crear), PUT (reemplazar), PATCH (modificar parcial), DELETE (borrar).
- [ ] Conozco los códigos de estado HTTP comunes (200, 201, 204, 400, 401, 403, 404, 500).
- [ ] Sé leer y validar sintaxis de JSON, XML y YAML.
