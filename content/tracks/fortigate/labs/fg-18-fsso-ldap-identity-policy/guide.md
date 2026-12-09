# FortiGate Identidad: Conector LDAP + Grupos en Políticas de Firewall

## Objetivos
- Integra FortiGate con un directorio OpenLDAP real en Linux para crear políticas de firewall basadas en identidad de usuario y grupo.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~35 min).
- Recursos recomendados en GNS3: **3 GB RAM**.

## Topología
**FGT1** (`fortigate`), **SW1** (`vios-l2`), **LDAP-SRV** (`noble-linux`), **PC1** (`vpcs`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FGT1 | `port2 (LAN)` | `10.40.0.1/24` | — |
| LDAP-SRV | `ens3` | `10.40.0.50/24` | 10.40.0.1 |
| PC1 | `eth0` | `10.40.0.100/24` | 10.40.0.1 |

## Tareas
1. Configura port2 de FGT1 con IP 10.40.0.1/24 y port1 WAN en 200.10.0.2/30.
2. Define el servidor LDAP `OPENLDAP-CORP` apuntando a `10.40.0.50` con Base DN `dc=corp,dc=local` y `cnid uid`.
3. Crea el grupo de usuarios `GRP-TI-LDAP` vinculando el match contra `OPENLDAP-CORP`.
4. Crea la política de firewall `LAN-IDENTITY` exigiendo el grupo `GRP-TI-LDAP` para salir hacia `port1` con NAT.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **FGT1**: `show user ldap OPENLDAP-CORP` *(40 pts)*
- **FGT1**: `show user group GRP-TI-LDAP` *(30 pts)*
- **FGT1**: `show firewall policy` *(30 pts)*

## Preguntas de repaso

- **¿Qué diferencia existe entre usar LDAP directamente en un grupo de firewall frente a FSSO (*Fortinet Single Sign-On*)?**
  Con LDAP directo el usuario realiza autenticación activa (portal cautivo, SSL-VPN o proxy) donde FortiGate valida credenciales contra `LDAP-SRV` bajo demanda; con FSSO la autenticación es pasiva y transparente leyendo eventos de inicio de sesión desde un colector o controlador de dominio.
- **¿Para qué sirven los atributos `dn` (Base DN) y `cnid` (`uid`) en `config user ldap`?**
  El Base DN (`dc=corp,dc=local`) indica el punto de partida en el árbol del directorio donde FortiGate buscará usuarios, y `cnid` (`uid`) especifica el atributo LDAP utilizado como identificador de nombre de usuario durante el inicio de sesión.
- **¿Cómo se verifica desde FortiOS CLI si una cuenta de OpenLDAP se autentica correctamente sin esperar tráfico de cliente?**
  Mediante `diagnose test authserver ldap OPENLDAP-CORP <usuario> <contraseña>`, que ejecuta un *bind* de prueba contra `10.40.0.50` y devuelve los grupos a los que pertenece el usuario.
- **¿Por qué en `config user group` se añade el servidor LDAP en `config match` además de listar el servidor en `member`?**
  Porque el bloque `config match` permite filtrar específicamente por un atributo `group-name` (DN del grupo en LDAP), evitando autorizar a cualquier usuario válido del directorio que no pertenezca al grupo corporativo deseado.
