---
title: "FortiGate Avanzado: Inspección Flow vs Proxy, SSL Deep Inspection, DNS Filter, RPF y Administración"
order: 16
duration: 45
objectives:
  - "Diferenciar los modos de inspección Flow-based y Proxy-based en FortiOS 7.4 según latencia, consumo de memoria y perfiles UTM compatibles."
  - "Implementar SSL/SSH Inspection (Certificate Inspection vs Deep Inspection) gestionando certificados CA en endpoints y exenciones HSTS."
  - "Configurar DNS Filter, Reverse Path Forwarding (Strict vs Loose RPF), Policy Routes y endurecimiento administrativo (Trusted Hosts, licencias y firmware)."
examTopics: ["FCP_FGT_AD-7.4"]
lab: "fg-11-utm-ssl-ips-appcontrol"
quiz:
  - q: "¿Cuál es la diferencia técnica principal entre el modo de inspección Flow-based y el modo Proxy-based en una política de firewall FortiOS 7.4?"
    options:
      - "Flow-based inspecciona paquetes al vuelo con mínima latencia y reenvía TCP directamente; Proxy-based termina la sesión TCP en el FortiGate, reconstruye el flujo completo y ofrece análisis más profundo."
      - "Proxy-based desactiva todos los perfiles Antivirus y Web Filter."
      - "Flow-based requiere reiniciar el FortiGate tras cada paquete inspeccionado."
      - "En FortiOS 7.4 el modo Flow-based es exclusivamente para tráfico IPsec."
    answer: 0
    explain: "Flow-based opera por streaming con menor latencia y memoria; Proxy-based actúa como intermediario TCP completo habilitando funciones avanzadas como reemplazo de páginas, DLP y Web Filter estricto."
  - q: "¿Qué ocurre si activas Deep SSL Inspection en FortiGate sin instalar el certificado CA del FortiGate en el almacén de confianza de los equipos clientes?"
    options:
      - "El tráfico HTTPS pasa automáticamente sin cifrado."
      - "Los navegadores muestran alertas de certificado no confiable (Untrusted CA / MITM) y bloquean sitios con HSTS."
      - "FortiGate deshabilita el modo NAT en la interfaz WAN."
      - "El filtro DNS deja de resolver consultas UDP 53."
    answer: 1
    explain: "En Deep Inspection el FortiGate re-firma dinámicamente el certificado del servidor con su propia CA; si el cliente no confía en esa CA, el navegador rechaza la conexión."
  - q: "¿Cuál es la diferencia entre Strict RPF y Loose RPF (Feasible Path) en FortiGate cuando un cliente recibe tráfico asimétrico?"
    options:
      - "Loose RPF (por defecto) solo exige que exista alguna ruta activa hacia la IP origen; Strict RPF exige además que la mejor ruta hacia la IP origen coincida exactamente con la interfaz por donde entró el paquete."
      - "Strict RPF permite cualquier paquete aunque no exista ruta de retorno."
      - "Loose RPF bloquea todo tráfico recibido por enlaces SD-WAN."
      - "No hay diferencia; ambos inspeccionan únicamente puertos TCP."
    answer: 0
    explain: "En topologías con rutas asimétricas (dual-ISP sin ECMP igualado), Strict RPF descarta paquetes cuya mejor ruta apunte a otra interfaz; Loose RPF solo verifica existencia de ruta activa."
  - q: "¿Qué efecto tiene configurar `trusthost` en una cuenta administrativa de FortiGate sin añadir una entrada para todas las subredes de gestión permitidas?"
    options:
      - "FortiGate acepta conexiones SSH/HTTPS únicamente desde las IPs o subredes declaradas en `trusthost`, descartando cualquier otro origen antes de mostrar el login."
      - "Convierte la cuenta en usuario de solo lectura sin acceso CLI."
      - "Habilita el acceso administrativo en la interfaz WAN pública por defecto."
      - "Desactiva la validación de contraseña para el usuario admin."
    answer: 0
    explain: "Trusted Hosts actúa como filtro de origen a nivel de plano de gestión; si se configura al menos un trusthost, cualquier origen fuera de esa lista recibe rechazo silencioso."
---
## Para qué sirve este tema

En el examen oficial **Fortinet FCP FortiGate 7.4 Administrator (`FCP_FGT_AD-7.4`)**, gran parte de las preguntas de diseño y troubleshooting giran en torno a decisiones arquitectónicas del motor UTM y del plano de control: elegir **Flow-based frente a Proxy-based**, evitar errores críticos al activar **Deep SSL Inspection**, filtrar dominios maliciosos en capa DNS con **DNS Filter**, impedir falsos descartes por **RPF (Reverse Path Forwarding)** en redes dual-WAN, aplicar **Policy Routes** y asegurar la consola administrativa con **Trusted Hosts**.

## Modos de Inspección: Flow-based vs. Proxy-based

En FortiOS 7.4, el modo de inspección (`inspection-mode`) se define por **política de firewall** (`flow` por defecto, o `proxy`). Esta elección determina qué motor analiza los perfiles de seguridad aplicados:

| Criterio | Flow-based (Streaming) | Proxy-based (TCP Termination) |
| :--- | :--- | :--- |
| **Arquitectura TCP** | Paquetes fluyen directamente; el motor IPS copia/escanea bytes al vuelo | FortiGate termina la sesión TCP del cliente y abre una segunda sesión hacia el servidor |
| **Latencia y Rendimiento** | Máximo rendimiento (acelerado por NPU/SPU) y mínima latencia | Mayor latencia y consumo de RAM por reconstrucción de buffers completos |
| **Comportamiento al detectar amenaza** | Envía reset TCP (`RST`) si se detecta tras iniciar la descarga | Retiene el último segmento hasta validar todo el archivo (protección más estricta) |
| **Funciones exclusivas** | Rápida inspección IPS/AppControl/WebFilter básico | **Explicit Proxy, WCCP, ICAP, FTP/SMTP DLP avanzado, mensajes HTTP de bloqueo personalizados completos** |

## Inspección SSL/SSH: Certificate Inspection vs. Deep Inspection

Dado que más del 90% del tráfico web viaja cifrado con TLS 1.2/1.3, un NGFW ciego al contenido cifrado no puede detectar malware dentro de HTTPS. FortiGate ofrece dos niveles de perfil SSL:

1. **SSL Certificate Inspection (Ligera):** No descifra el tráfico HTTP interno. Inspecciona únicamente el **SNI (*Server Name Indication*)** del *ClientHello* y el **CN/SAN** del certificado servidor durante el handshake TLS. Permite aplicar **Web Filter** y **Application Control** básico sin provocar advertencias de certificado en los navegadores.
2. **Deep SSL Inspection (Descifrado MITM autorizado):** FortiGate intercepta el handshake TLS, valida el certificado real del sitio externo, genera dinámicamente un certificado espejo firmado con su propia **CA interna** (ej. `Fortinet_CA_SSL`) y descifra el contenido completo para **Antivirus, IPS, DLP y filtrado de URLs exactas**.
   - **Requisito obligatorio:** Desplegar el certificado `.cer` de `Fortinet_CA_SSL` mediante GPO/MDM en la carpeta *Trusted Root Certification Authorities* de todos los endpoints.
   - **Exenciones obligatorias:** Sitios bancarios, actualizaciones de SO o apps con *Certificate Pinning* y **HSTS** estricto deben añadirse en la lista de exención (`Exempt from SSL Inspection`) por categoría o FQDN.

## DNS Filter, Policy Routes y Reverse Path Forwarding (RPF)

### DNS Filter
Actúa sobre paquetes UDP/TCP `53` (y DoT/DoH si se inspecciona) **antes** incluso de que el cliente abra la conexión TCP al sitio malicioso. Permite consultar **FortiGuard DNS Rating**, bloquear dominios de phishing/C2/botnets, forzar **SafeSearch** y redirigir dominios bloqueados hacia una IP de portal local (`redirect-portal`).

### Policy Routes (PBR en FortiGate)
Evaluadas **antes** que la tabla de rutas tradicional (`RIB/FIB`), las **Policy Routes** (`config router policy`) permiten desviar tráfico según interfaz de entrada, IP origen/destino, protocolo L4 y puerto hacia un gateway o interfaz específica. Si no hay coincidencia, FortiGate continúa evaluando el *routing table lookup* estándar (o SD-WAN rules).

### RPF (*Reverse Path Forwarding*) y Rutas Asimétricas
Para evitar *IP Spoofing*, FortiGate verifica al recibir el primer paquete de una sesión que exista una ruta de retorno hacia la **IP de origen** a través de la interfaz de ingreso:
- **Loose RPF / Feasible Path (por defecto en FortiOS):** Acepta el paquete si **existe cualquier ruta activa** en la tabla de enrutamiento hacia la IP origen que apunte por la interfaz entrante (aunque no sea la mejor métrica, crucial en **SD-WAN** con múltiples ISPs).
- **Strict RPF (`set strict-src-check enable`):** Exige que la **única mejor ruta** en la FIB hacia el origen apunte exactamente por la interfaz por donde llegó el paquete; de lo contrario, el debug flow reportará `reverse path check fail, drop`.

```text
! Configuración CLI de Policy Route, DNS Filter y Trusthost administrativo en FortiOS 7.4
config system admin
    edit "secadmin"
        set accprofile "super_admin"
        set trusthost1 10.10.10.0 255.255.255.0
        set password EncrClaveFuerte2026!
    next
end
!
config firewall policy
    edit 10
        set name "LAN_to_WAN_DeepSSL"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        set srcaddr "all"
        set dstaddr "all"
        set schedule "always"
        set service "ALL"
        set inspection-mode proxy
        set utm-status enable
        set ssl-ssh-profile "deep-inspection"
        set dnsfilter-profile "default"
        set av-profile "default"
        set nat enable
    next
end
!
! Diagnóstico de RPF y sesiones en tiempo real
diagnose debug flow filter addr 10.10.10.50
diagnose debug flow show function-name enable
diagnose debug enable
diagnose debug flow trace start 20
```

## Administración Segura, Licenciamiento y Firmware

Las buenas prácticas de operación en `FCP_FGT_AD-7.4` incluyen:
- **Trusted Hosts + Local-In Policies:** Combinar `trusthost` en cada administrador con **Local-In Policies** para limitar SSH/HTTPS exclusivamente a la VLAN de gestión y deshabilitar HTTP/Telnet en interfaces WAN.
- **FortiGuard & Licencias:** Si expira la licencia de FortiGuard, IPS/AV siguen operando con la última base descargada, pero **Web Filter** y **DNS Filter** basados en categorías cloud dejan de resolver salvo que esté marcada la opción *Allow websites when a rating error occurs* (modo fail-open controlado).
- **Actualización de Firmware (Upgrade Path):** Nunca saltar versiones directamente; seguir siempre la matriz oficial **Upgrade Path** de Fortinet (respaldo previo de configuración `.conf` + verificación de estado de HA en clusters FGCP antes de subir la imagen).

## Errores comunes

- **Activar `set strict-src-check enable` en arquitecturas Dual-WAN con rutas asimétricas:** provoca caídas intermitentes (`reverse path check fail, drop`) cuando el tráfico entra por WAN2 pero la ruta de mejor distancia administrativa apunta a WAN1.
- **Configurar `trusthost` en el usuario `admin` dejando una sola IP de portátil:** si cambia la IP del administrador por DHCP o VPN, nadie podrá volver a acceder por SSH/GUI desde otras redes sin usar el puerto consola físico.
- **Aplicar una política `Flow-based` esperando funciones exclusivas de `Proxy-based`:** opciones como redirección ICAP o análisis DLP completo requieren cambiar explícitamente `set inspection-mode proxy` en la política.
- **Habilitar Deep SSL Inspection sin exenciones bancarias/médicas ni despliegue de CA:** genera bloqueo inmediato de navegación corporativa por errores de confianza TLS/HSTS.

## Checklist antes de avanzar

- [ ] Selecciono entre inspección **Flow-based** y **Proxy-based** según latencia y capacidades UTM necesarias.
- [ ] Despliego **Deep SSL Inspection** distribuyendo la CA raíz del FortiGate y configurando exenciones HSTS/Pinning.
- [ ] Diagnostico descartes **RPF** (`Strict` vs `Loose`) con `diagnose debug flow` y ordeno **Policy Routes** antes de la FIB.
- [ ] Aseguro cuentas administrativas mediante `trusthost`, Local-In Policies, copias de respaldo y rutas oficiales de firmware.
