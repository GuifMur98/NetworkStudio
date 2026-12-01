# Acceso remoto seguro con SSH

## Objetivos

- Explicar las vulnerabilidades inherentes a Telnet (tráfico en texto claro).
- Configurar Secure Shell (SSHv2) en Cisco IOS.
- Generar llaves criptográficas RSA con longitud segura (2048 bits).
- Proteger las líneas VTY forzando `transport input ssh`.

## Topología

```text
[ PC1 (Cliente SSH) ] ======= Gi0/0 (192.168.1.0/24) ======= [ R1 (Servidor SSHv2) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP |
|---|---|---|
| R1 | Gi0/0 | 192.168.1.1/24 |
| PC1 | Eth0 | 192.168.1.10/24 |

## Tareas

### Tarea 1 — Prerrequisitos de SSH en R1
1. Asigna el hostname: `hostname R1`.
2. Asigna el dominio: `ip domain-name networkstudio.local`.
3. Crea el usuario con secret: `username admin privilege 15 algorithm-type scrypt secret Cisco123!`.

### Tarea 2 — Generación de Llaves y Versión
1. Genera las claves RSA: `crypto key generate rsa modulus 2048`.
2. Fuerza versión 2: `ip ssh version 2`.
3. Ajusta timeout a 60s: `ip ssh time-out 60`.

### Tarea 3 — Asegurar Líneas VTY
1. Accede a las líneas VTY:
   - `line vty 0 4`
   - `transport input ssh`
   - `login local`

## Verificación

- `show ip ssh` mostrando versión 2.0 activa.
- Conexión SSH validando usuario y contraseña cifrados.

## Preguntas de repaso

1. ¿Por qué es requisito configurar un `hostname` y un `ip domain-name` antes de generar las claves RSA?
   *Porque el nombre completo de la llave pública se compone de la concatenación `<hostname>.<domain-name>`.*
2. ¿Qué ocurre si un usuario intenta conectarse por Telnet a un router configurado con `transport input ssh`?
   *El router rechaza inmediatamente la conexión TCP en el puerto 23 con el mensaje "Connection refused by remote host".*
3. ¿Cuál es el puerto TCP estándar de escucha para SSH?
   *El puerto TCP 22.*
