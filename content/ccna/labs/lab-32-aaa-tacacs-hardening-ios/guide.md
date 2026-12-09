# Hardening Cisco IOS, AAA (TACACS+) y Protección SSH

## Objetivos
- Activar `aaa new-model` con servidor TACACS+ y método de respaldo `local`.
- Endurecer contraseñas, líneas VTY, servidor SSHv2 y servicios expuestos en el plano de control.

## Topología
```text
 [ R1-SEC ] Gi0/0 ========= Gi0/0 [ SW-MGMT ]
 10.99.0.1/24                     Vlan99: 10.99.0.2/24
```

## Direccionamiento
| Dispositivo | Interfaz | IP / Máscara |
| :--- | :--- | :--- |
| R1-SEC | Gi0/0 | 10.99.0.1/24 |
| SW-MGMT | Vlan99 | 10.99.0.2/24 |

## Tareas
1. Configura la IP de gestión en `R1-SEC` y `SW-MGMT`.
2. Activa `aaa new-model`, configura `tacacs server ISE` con IP `10.99.0.50` y define `aaa authentication login VTY_LOGIN group tacacs+ local`.
3. Aplica `service password-encryption`, `security passwords min-length 8`, `banner motd` y usuario `netadmin` con `secret`.
4. Genera llaves RSA de 2048 bits, activa `ip ssh version 2`, `login block-for 120 attempts 3 within 60` y aplica `login authentication VTY_LOGIN` + `transport input ssh` en `line vty 0 4`.

## Verificación
- `show ip ssh` confirma `SSH Enabled - version 2.0`.
- `show login` muestra el estado de protección contra fuerza bruta (`Quiet-Mode`).

## Preguntas de repaso

1. **¿Por qué se incluye `local` al final de `aaa authentication login VTY_LOGIN group tacacs+ local`?**
   *Actúa como método de respaldo (*fallback*): si el servidor TACACS+ (`10.99.0.50`) no responde, el router consulta la base local de usuarios; si respondiera rechazando credenciales, no recurre a `local`.*
2. **¿Qué diferencia de seguridad existe entre TACACS+ y RADIUS respecto al cifrado del tráfico?**
   *TACACS+ opera sobre TCP/49 y cifra todo el cuerpo del paquete (incluido usuario, contraseña y autorización), mientras que RADIUS usa UDP y solo cifra la contraseña.*
3. **¿Qué efecto produce `login block-for 120 attempts 3 within 60` en el plano de control?**
   *Si detecta 3 intentos fallidos de acceso en 60 segundos, activa `Quiet-Mode` durante 120 segundos y bloquea nuevas solicitudes SSH/Telnet desde orígenes no exentos.*
4. **¿Por qué conviene deshabilitar `ip http server` y `cdp run` en dispositivos expuestos?**
   *Reduce la superficie de ataque al cerrar interfaces web sin cifrado y evitar la fuga de información de topología, versión de IOS e IPs de gestión mediante CDP.*
