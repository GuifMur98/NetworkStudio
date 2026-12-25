# Terraform IaC, Autenticación API REST (CRUD) y Verificación OS Cliente

## Objetivos

- Verificar parámetros IPv4, puerta de enlace y resolución de nombres en el sistema operativo cliente Linux (CCNA Topic `1.10`).
- Habilitar acceso HTTP/HTTPS autenticado en un router Cisco IOS (`R1`) como endpoint de automatización.
- Comprender y probar la autenticación en APIs REST (`Basic`, `Bearer Token` y `API Key`) junto con los métodos CRUD (`GET`, `POST`, `PUT`/`PATCH`, `DELETE`) en formato JSON (`6.5`, `6.7`).
- Escribir un manifiesto declarativo **Terraform HCL** (`main.tf`) identificando proveedores, recursos y el flujo `init -> plan -> apply` (`6.6`).

## Topología

```text
[ DEV-CTL (noble-linux) ] eth0 <----------> Gi0/0 [ R1 (vios-l3) ]
     10.75.0.10/24                                  10.75.0.1/24
                                                    Lo0: 10.75.255.1/32
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `DEV-CTL` | `eth0` | `10.75.0.10/24` | `10.75.0.1` |
| `R1` | `Gi0/0` | `10.75.0.1/24` | `—` |
| `R1` | `Loopback0` | `10.75.255.1/32` | `—` |

## Tareas

1. **Verificación de red en cliente Linux (`1.10`):** En `DEV-CTL`, asigna `10.75.0.10/24` con gateway `10.75.0.1` y añade `10.75.0.1 r1.lab.local` en `/etc/hosts`. Verifica con `ip -4 addr show`, `ip route` y `getent hosts r1.lab.local`.
2. **Preparación de `R1`:** Configura `Gi0/0` (`10.75.0.1/24`) y `Loopback0` (`10.75.255.1/32`), crea el usuario `netops` con privilegio 15 y habilita `ip http server`, `ip http secure-server` e `ip http authentication local`.
3. **Autenticación REST API y CRUD (`6.5`, `6.7`):** Desde `DEV-CTL`, verifica conectividad HTTP/HTTPS con `curl -k -u netops:CiscoNetOps26! https://10.75.0.1/level/15/exec/-/show/ip/interface/brief/CR` y practica la estructura de cabeceras `Authorization: Basic ...`, `Authorization: Bearer <token>`, `Content-Type: application/json` y `Accept: application/json`.
4. **Manifiesto Terraform HCL (`6.6`):** Crea `/root/iac-lab/main.tf` declarando el bloque `terraform { required_providers { ... } }`, el `provider` apuntando a `10.75.0.1` y un bloque `resource` declarativo para gestionar interfaces/Loopbacks de `R1` como código versionable.

## Verificación

- En `R1`: `show ip interface brief` debe mostrar `10.75.0.1` y `10.75.255.1` en estado `up/up`.
- En `R1`: `show running-config | include ip http` confirma `ip http server` / `ip http secure-server` e `ip http authentication local`.
- En `DEV-CTL`: `ip route` muestra la red conectada `10.75.0.0/24` y la ruta por defecto `default via 10.75.0.1`.
- En `DEV-CTL`: `cat /root/iac-lab/main.tf` contiene los bloques `terraform`, `resource` y la IP objetivo `10.75.0.1`.

## Preguntas de repaso

1. **¿Qué mapeo existe entre las operaciones CRUD y los verbos HTTP en una API REST?**
   *`Create` corresponde a `POST`, `Read` a `GET`, `Update` a `PUT` (reemplazo completo) o `PATCH` (modificación parcial), y `Delete` a `DELETE`.*
2. **¿Cuál es la diferencia entre autenticación `Basic` y `Bearer Token` en peticiones REST?**
   *`Basic` envía usuario y contraseña codificados en Base64 en cada petición (imprescindible usar HTTPS); `Bearer` envía un token opaco o JWT temporal obtenido previamente de un endpoint de autenticación.*
3. **¿Por qué Terraform utiliza un archivo de estado (`terraform.tfstate`)?**
   *Para comparar el estado deseado declarado en los archivos `.tf` frente al estado real de la infraestructura y calcular en `terraform plan` el delta exacto de creación, modificación o destrucción.*
4. **¿Qué comandos verifican la configuración IP y puerta de enlace de un cliente Linux frente a Windows?**
   *En Linux se utilizan `ip addr` / `ip route` / `nmcli`; en Windows se utilizan `ipconfig /all` y `route print`.*
