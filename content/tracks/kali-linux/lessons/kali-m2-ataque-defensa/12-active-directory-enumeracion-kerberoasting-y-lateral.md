---
title: "Active Directory: Enumeración BloodHound, Kerberoasting, Pass-the-Hash y Hardening"
order: 12
duration: 55
objectives:
  - "Comprender la arquitectura de **Active Directory** y los protocolos clave de autenticación y directorio (**Kerberos** 88, **LDAP** 389/636 y **SMB** 445)."
  - "Mapear rutas de ataque por permisos y ACLs con **BloodHound/SharpHound** y auditar **AS-REP Roasting** y **Kerberoasting** mediante la suite Impacket."
  - "Explicar el movimiento lateral con **Pass-the-Hash** (`NetExec`/`impacket-psexec`) y diseñar controles Blue Team como **Tiering**, **gMSA**, **Protected Users** y **AES-only**."
examTopics: ["OSCP Active Directory", "Blue Team AD"]
lab: "kali-13-ad-wireless-y-reporte-pentest"
quiz:
  - q: "¿Qué requisito debe cumplir una cuenta de dominio para ser vulnerable a **AS-REP Roasting** mediante `GetNPUsers.py`?"
    options:
      - "Tener configurado un Service Principal Name (SPN) sobre un servidor web IIS."
      - "Pertenecer exclusivamente al grupo `Domain Admins` con contraseña de 24 caracteres."
      - "Tener habilitado el cifrado AES-256 obligatorio en Kerberos."
      - "Tener marcada la opción `Do not require Kerberos preauthentication` (`DONT_REQ_PREAUTH`) en sus atributos."
    answer: 3
    explain: "Sin preautenticación Kerberos, cualquier solicitante puede pedir un mensaje `AS-REP` cifrado parcialmente con el hash del usuario y auditarlo offline."
  - q: "¿Qué indicador en los registros de seguridad del Domain Controller delata frecuentemente un intento masivo de **Kerberoasting**?"
    options:
      - "Múltiples eventos **4624** de inicio de sesión interactivo por consola física."
      - "Un pico anómalo de eventos **4769** (*Kerberos Service Ticket Operations*) solicitando tickets TGS con tipo de cifrado heredado **RC4 (`0x17`)**."
      - "Desconexiones consecutivas del servidor DHCP en la VLAN de voz."
      - "Errores de expiración de certificados HTTPS en el servidor proxy."
    answer: 1
    explain: "El Event ID `4769` registra emisiones de TGS; un volumen elevado de solicitudes hacia SPNs solicitando cifrado `0x17` (RC4) es firma clásica de Kerberoasting."
  - q: "¿Por qué las cuentas **gMSA** (*Group Managed Service Accounts*) mitigan de forma efectiva el riesgo de Kerberoasting?"
    options:
      - "Porque deshabilitan el protocolo Kerberos y fuerzan NTLMv1 en toda la red."
      - "Porque bloquean las consultas LDAP desde el puerto 389."
      - "Porque Active Directory gestiona y rota automáticamente contraseñas aleatorias de 120 bytes de alta entropía imposibles de descifrar por diccionario."
      - "Porque eliminan el puerto SMB 445 en los controladores de dominio."
    answer: 2
    explain: "Aunque un atacante obtenga el ticket TGS de un servicio bajo gMSA, su contraseña aleatoria de 120 bytes hace inviable el cracking offline."
  - q: "¿Qué permite realizar la técnica de **Pass-the-Hash (PtH)** usando herramientas como `NetExec` o `impacket-psexec`?"
    options:
      - "Autenticarse ante servicios SMB/WinRM remotos presentando directamente el hash **NT** de la cuenta sin conocer la contraseña en texto claro."
      - "Descifrar contraseñas almacenadas con `bcrypt` en servidores Linux."
      - "Capturar tramas inalámbricas WPA3-SAE sin estar asociado al punto de acceso."
      - "Cambiar la tabla de enrutamiento OSPF de un router Cisco."
    answer: 0
    explain: "En el flujo de autenticación NTLM, el desafío criptográfico se valida usando el hash NT como clave derivada, por lo que no se requiere el texto plano."
---
## Para qué sirve este tema

Más del 80 % de las redes corporativas centralizan identidades, políticas de grupo y recursos mediante **Active Directory (AD)**. Por ello, exámenes prácticos como OSCP PEN-200 y auditorías internas evalúan la capacidad para enumerar relaciones de confianza en un dominio, detectar debilidades en Kerberos y frenar el movimiento lateral. Entender el flujo entre **Domain Controller (DC)**, clientes y servicios permite al **Blue Team** cerrar vectores estructurales antes de que un incidente menor escale al compromiso del bosque.

## Arquitectura de Active Directory y protocolos esenciales

Un **Domain Controller (DC)** administra objetos del directorio (usuarios, equipos, grupos, GPOs) y funciona como Centro de Distribución de Claves (**KDC**) para **Kerberos**. Las operaciones diarias entre clientes y DC dependen de tres protocolos principales:

| Protocolo y puerto | Función en Active Directory | Exposición analizada en auditoría | Control Blue Team recomendado |
| :--- | :--- | :--- | :--- |
| **Kerberos (`88/TCP-UDP`)** | Emite tickets **TGT** (`AS-REQ`/`AS-REP`) y **TGS** (`TGS-REQ`/`TGS-REP`) | AS-REP Roasting, Kerberoasting y delegación insegura | Forzar **AES-256**, habilitar **Protected Users** y **gMSA** |
| **LDAP / LDAPS (`389` / `636`)** | Consulta y modifica objetos, SPNs y ACLs del directorio | Enumeración masiva de usuarios, grupos y rutas SharpHound | Exigir **LDAPS** + *LDAP Signing* y *Channel Binding* |
| **SMB (`445/TCP`)** | Acceso a `SYSVOL`, `NETLOGON`, recursos compartidos y RPC | Pass-the-Hash y recolección de sesiones activas | Habilitar **SMB Signing** y segmentar acceso lateral |

La autenticación **Kerberos** opera en dos fases: primero, el cliente demuestra su identidad en `AS-REQ` (preautenticación cifrada con la clave derivada de su contraseña) y recibe un **TGT** emitido por el KDC. Luego, para acceder a un servicio, presenta el TGT en `TGS-REQ` solicitando el **SPN** (*Service Principal Name*) correspondiente, y el KDC devuelve un **TGS** cifrado con la clave de la cuenta de servicio asociada.

## Enumeración con BloodHound, AS-REP Roasting y Kerberoasting

**BloodHound** construye el grafo de permisos de Active Directory ingiriendo datos de **SharpHound** o `bloodhound-python` vía LDAP/SMB. Permite detectar caminos hacia cuentas privilegiadas analizando membresías anidadas, sesiones abiertas y permisos abusivos en ACLs (`GenericAll`, `WriteDacl`, `ForceChangePassword`).

Dos técnicas clásicas auditan credenciales Kerberos sin generar intentos fallidos masivos de inicio de sesión:

1. **AS-REP Roasting (`GetNPUsers.py`):** si una cuenta posee el atributo `DONT_REQ_PREAUTH`, cualquier usuario puede solicitar su `AS-REP` y evaluar offline el material cifrado (`hashcat -m 18200`).
2. **Kerberoasting (`GetUserSPNs.py`):** cualquier usuario autenticado puede pedir un ticket **TGS** para cuentas con **SPN** registrado. Si la cuenta acepta cifrado heredado **RC4-HMAC (`etype 23`)** y tiene contraseña débil, el ticket puede auditarse offline (`hashcat -m 13100`).

```bash
# 1. Enumerar cuentas sin preautenticación Kerberos (AS-REP Roasting)
impacket-GetNPUsers corp.local/ -usersfile users.txt -no-pass -dc-ip 10.88.15.10

# 2. Solicitar tickets TGS para SPNs usando una cuenta estándar de dominio
impacket-GetUserSPNs corp.local/j.perez:'PassUsuario2026!' -dc-ip 10.88.15.10 -request

# 3. Recolectar objetos y ACLs de AD para BloodHound
bloodhound-python -u j.perez -p 'PassUsuario2026!' -d corp.local -ns 10.88.15.10 -c All
```

Para la detección **Blue Team**, Kerberoasting deja rastro en el visor del DC mediante el **Event ID 4769** (*Kerberos Service Ticket Operations*) solicitando cifrado `0x17` (**RC4-HMAC**) hacia múltiples SPNs en un intervalo breve.

## Movimiento lateral Pass-the-Hash y endurecimiento integral de AD

Al recuperar el hash **NT** de una cuenta administrativa, **Pass-the-Hash (PtH)** permite autenticarse contra servicios que acepten NTLM usando herramientas como **NetExec (`nxc`)** o `impacket-psexec`, ya que el desafío NTLM se valida directamente con el hash NT. En redes corporativas sin segmentación ni solución LAPS, verificar con `nxc smb` en qué servidores una misma cuenta local tiene privilegio administrativo (*Pwn3d!*) revela de inmediato la magnitud del riesgo lateral sobre la subred auditada.

```bash
# Validar alcance SMB con NetExec y ejecutar sesión administrativa controlada
nxc smb 10.88.15.0/24 -u svc_deploy -H aad3b435b51404eeaad3b435b51404ee:NTHASH_HEX
impacket-psexec corp.local/svc_deploy@10.88.15.20 -hashes :NTHASH_HEX
```

Además del análisis de cuentas, el auditor revisa el recurso compartido `SYSVOL` en busca de scripts de inicio o políticas heredadas, y verifica si existen sesiones administrativas activas expuestas en estaciones de nivel inferior (`Tier 2`) donde un atacante local podría extraer material de credenciales de la memoria LSASS.

| Pilar de endurecimiento AD | Mecanismo técnico | Vector neutralizado |
| :--- | :--- | :--- |
| **Modelo Tiering + LAPS** | Aislar cuentas `Tier 0` en DCs y rotar claves locales únicas | Impide que un hash local en estación (`Tier 2`) escale al dominio |
| **Cuentas gMSA** | Contraseñas aleatorias de 120 bytes rotadas automáticamente | Neutraliza **Kerberoasting** frente a ataques por diccionario |
| **Grupo Protected Users** | Bloquea NTLM, delegación Kerberos y exige **AES** | Mitiga **Pass-the-Hash** y caché de credenciales críticas |
| **AES-only + SMB Signing** | Deshabilitar `RC4` en Kerberos y exigir firma SMB | Elimina degradación RC4 y ataques *SMB Relay* |

```powershell
# Auditoría y endurecimiento rápido en PowerShell (Controlador de Dominio)
Get-ADUser -Filter {DoesNotRequirePreAuth -eq $true} | Select-Object SamAccountName
Get-ADUser -Filter {ServicePrincipalName -ne "$null"} -Properties KerberosEncryptionType
Add-ADGroupMember -Identity "Protected Users" -Members "adm_tier0"
```

## Errores comunes

- **Solicitar tickets Kerberos con desfase horario superior a 5 minutos respecto al DC:** provoca `KRB_AP_ERR_SKEW`; sincroniza reloj con el DC antes de enumerar.
- **Asumir que todo SPN es vulnerable:** las cuentas de máquina (`HOSTNAME$`) y **gMSA** emplean secretos aleatorios largos imposibles de descifrar.
- **Reutilizar contraseñas de administrador local entre estaciones:** habilita movimiento lateral inmediato vía Pass-the-Hash.
- **Exponer puertos `88`, `389` y `445` del DC hacia subredes de usuarios sin segmentación.**

## Checklist antes de avanzar

- [ ] Diferenciar intercambios Kerberos **AS-REQ/AS-REP (TGT)** y **TGS-REQ/TGS-REP (TGS)** en el puerto `88`.
- [ ] Interpretar grafos de rutas privilegiadas y ACLs para **BloodHound**.
- [ ] Distinguir condiciones y detección (**Event ID 4769 RC4**) de **AS-REP Roasting** y **Kerberoasting**.
- [ ] Comprender **Pass-the-Hash** con `NetExec` e `impacket-psexec` sobre SMB `445`.
- [ ] Aplicar endurecimiento AD: **Tiering**, **LAPS**, **gMSA**, **Protected Users** y **AES-only**.
