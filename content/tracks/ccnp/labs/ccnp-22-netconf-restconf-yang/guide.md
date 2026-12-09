# NETCONF y RESTCONF: configura el router con modelos YANG

## Objetivos
- Comprender la arquitectura basada en modelos YANG para separar datos de configuración y estado operativo.
- Habilitar los servicios HTTP/HTTPS (`ip http secure-server`) y credenciales privilegiadas requeridas para APIs programables en `R1`.
- Consultar y modificar interfaces del router mediante peticiones RESTCONF (`GET`/`PATCH`) o sesiones NETCONF sobre SSH (`830`).
- Validar las capacidades de los modelos YANG (`ietf-interfaces` o `Cisco-IOS-XE-native`) desde `CTRL-LINUX`.

## Topología
```text
+------------+   eth0 ---- Gi0/0   +-------+
| CTRL-LINUX |=====================|  R1   |
|noble-linux |    10.22.1.0/30     |vios-l3|
+------------+                     +-------+
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Rol |
| :--- | :--- | :--- | :--- |
| CTRL-LINUX | eth0 / Lo | `10.22.1.1/30` | Cliente RESTCONF (`curl`/`requests`) y NETCONF |
| R1 | Gi0/0 / Lo0 | `10.22.2.1/30` | Servidor HTTPS / API YANG |

## Tareas
1. Configura la conectividad IP entre `CTRL-LINUX` y `R1` asegurando alcance hacia el puerto TCP `443` y `830`.
2. En `R1`, configura `ip domain-name yang.local`, genera llaves RSA de `2048` bits y crea el usuario `admin` con `privilege 15`.
3. Habilita `ip http server` e `ip http secure-server` en `R1` (y en plataformas IOS-XE habilita `restconf` y `netconf-yang`).
4. Desde `CTRL-LINUX`, realiza una petición HTTPS con cabecera `Accept: application/yang-data+json` para consultar el estado de interfaces.
5. Verifica que la configuración HTTP segura y las credenciales locales están operativas en `R1`.

## Verificación
- Ejecuta `show running-config | include netconf|restconf|http` en `R1` y confirma la presencia de `ip http secure-server`.
- Desde `CTRL-LINUX`, valida con `curl -k -u admin:cisco https://<IP-R1>/restconf/data/ietf-interfaces:interfaces` la respuesta JSON en plataformas RESTCONF habilitadas.

## Preguntas de repaso
1. **¿Qué papel cumple YANG frente a NETCONF y RESTCONF?**  
   YANG es el lenguaje de modelado de datos (el esquema), mientras que NETCONF (XML sobre SSH/830) y RESTCONF (JSON/XML sobre HTTPS/443) son los protocolos de transporte que leen y escriben dichos datos.
2. **¿Por qué RESTCONF utiliza los encabezados HTTP `application/yang-data+json`?**  
   Para negociar el formato de serialización YANG estándar sobre HTTP (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) y distinguir respuestas RESTCONF de tráfico web convencional.
3. **¿Qué ventaja operativa aporta NETCONF frente al scraping de CLI?**  
   Ofrece transacciones atómicas (`candidate` / `running` / `rollback-on-error`), validación estricta contra el esquema YANG antes de aplicar cambios y respuestas estructuradas independientes del formato visual del CLI.
