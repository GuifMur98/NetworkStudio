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
