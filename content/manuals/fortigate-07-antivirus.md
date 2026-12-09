---
title: "FortiGate 07 · Antivirus, Inspección Flow-Based vs Proxy-Based y Sandbox"
order: 16
category: "Fortinet FortiGate"
description: "Protección contra malware en FortiOS: motores de inspección Flow y Proxy, firmas FortiGuard, heurística CDR (Content Disarm & Reconstruction) y Outbreak Prevention."
readTimeMinutes: 45
---

# Manual Técnico: Antivirus, Motores Flow vs Proxy y Sandbox en FortiGate

La inspección perimetral contra malware actúa como el primer filtro de intercepción antes de que una carga útil maliciosa alcance la memoria de un endpoint o servidor interno. En redes modernas, el malware ya no llega únicamente como un archivo `.exe` adjunto por correo electrónico sin cifrar; hoy se distribuye fragmentado en archivos comprimidos protegidos, scripts ofuscados descargados por HTTPS/TLS 1.3, documentos Office con macros polimórficas, PDFs con JavaScript incrustado y tráfico SMB lateral entre segmentos VLAN.

En **FortiOS 7.x**, la protección antimalware no es un único bloque monolítico: combina dos arquitecturas de inspección configurables por política (**Flow-Based** y **Proxy-Based**), múltiples motores analíticos locales y en la nube (**Firmas FortiGuard**, **AI-Based Malware Detection**, **Grayware**, **Outbreak Prevention**), reconstrucción activa de documentos (**CDR — Content Disarm & Reconstruction**) e integración nativa de detonación dinámica con **FortiSandbox**. Elegir incorrectamente el modo de inspección o subdimensionar los límites de búfer (`oversize-limit`) puede derivar en fugas silenciosas de malware o en colapsos de memoria del demonio `wad`.

---

## 1. Arquitectura de Inspección Antivirus: Flow-Based vs Proxy-Based

![Pipeline Antivirus FortiOS: Modo Flow-Based frente a Proxy-Based y FortiSandbox](/illustrations/manuals/fortigate-07-antivirus.svg)

Desde FortiOS 6.2 en adelante, el modo de inspección dejó de ser una propiedad global del VDOM para definirse **directamente dentro de cada `firewall policy`** (`set inspection-mode flow | proxy`). Esta granularidad permite dedicar políticas `flow` ultrarrápidas al tráfico de centros de datos o voz/vídeo, mientras se asignan políticas `proxy` con capacidades forenses y sanitización CDR a la navegación de usuarios y recepción de correo.

### Flujo Interno en Modo `Flow-Based` (Streaming Single-Pass)
1. **Recepción y Descodificación en Streaming:** Conforme los paquetes TCP atraviesan el firewall, el motor unificado **`ipsengine`** (asistido por los procesadores **NP6/NP7** y **CP8/CP9**) reordena el flujo TCP en tiempo real y almacena únicamente una ventana deslizante reducida en memoria.
2. **Entrega Inmediata al Cliente:** A diferencia de un proxy tradicional, **el FortiGate reenvía los bytes iniciales del archivo al navegador del cliente antes de que finalice la descarga completa**.
3. **Detección Tardía y Corte TCP:** Si la firma maliciosa se encuentra hacia el final del archivo, el último paquete coincide con la base de datos AV en el instante en que completa la transferencia. En ese momento, el `ipsengine` **descarta el último paquete** (impidiendo que el archivo se ensamble completo en el disco del cliente), inyecta un `TCP RST` hacia ambos extremos y registra el incidente. *Nota:* En escenarios de archivos sin tamaño declarado (*chunked*) o si el cliente procesa flujos parcialmente descargados, la ventana de protección del modo `flow` resulta menos determinista que el almacenamiento completo en proxy.

### Flujo Interno en Modo `Proxy-Based` (Store-and-Forward con `wad`)
1. **Terminación Dual de Sesión TCP:** El proceso **`wad`** (*WAN Optimization / Web Application Daemon*) actúa como proxy transparente completo: termina la conexión TCP del cliente y abre una segunda conexión TCP independiente hacia el servidor destino.
2. **Almacenamiento en Búfer (*Buffering*) y Reconstrucción:** A medida que llegan los segmentos HTTP/FTP/SMTP/IMAP/POP3, `wad` reconstruye el objeto íntegro en memoria RAM (sujeto al límite `oversize-limit` configurado en el `protocol-options` profile). El cliente **no recibe el archivo completo** hasta que el escaneo termina; mientras tanto, `wad` puede mantener viva la conexión mediante técnicas como *Client Comforting* (envío lento de pocos bytes iniciales) o *Server Comforting*.
3. **Tubería Completa de Análisis:** Sobre el archivo ya reconstruido en memoria se ejecutan secuencialmente: descompresión recursiva (ZIP, RAR, 7z, GZIP hasta N capas), validación de hashes contra caché local y **Outbreak Prevention**, escaneo con firmas normales/extendidas + **AI Machine Learning**, **Content Disarm & Reconstruction (CDR)** y, si el archivo es desconocido y sospechoso, envío a **FortiSandbox**.
4. **Decisión Determinista:** Si el veredicto es malicioso, el archivo jamás abandona el firewall hacia el cliente; en su lugar, FortiGate entrega una página HTML de reemplazo personalizable (*Replacement Message*), envía la muestra a cuarentena local/FortiAnalyzer y bloquea la transacción limpia.

### Comparativa Técnica Detallada: Flow vs Proxy Antivirus

| Dimensión Operativa | Modo `Flow-Based` (`ipsengine`) | Modo `Proxy-Based` (`wad`) |
| :--- | :--- | :--- |
| **Mecanismo de búfer** | Streaming paquete a paquete con ventana mínima | Almacenamiento completo del archivo en memoria antes de liberar entrega |
| **Latencia percibida** | Mínima (casi nula) | Ligera pausa final mientras concluye el escaneo y CDR |
| **Aceleración Hardware** | Máxima: descarga de sesiones en **NP6/NP7** y patrones en **CP8/CP9** | Usa **CP8/CP9** para TLS/patrones, pero la gestión TCP/HTTP recae en CPU/RAM de `wad` |
| **Capacidad de Firmas AV** | Normal, Extended, Extreme, AI Machine Learning y Outbreak Prevention | Todo lo anterior + **CDR**, **Quarantine** en disco/FortiAnalyzer y *External Malware Blocklist* completa |
| **Páginas de Reemplazo HTTP** | Limitadas (corte TCP RST o mensaje básico en algunos casos) | Completas y personalizadas en HTTP/HTTPS (con Deep Inspection) y notificaciones SMTP |
| **Protocolos compatibles** | HTTP, HTTPS (con Deep Inspection), SMTP, POP3, IMAP, FTP, CIFS/SMB | HTTP, HTTPS, FTP, SMTP, POP3, IMAP, CIFS/SMB, MAPI, NNTP |
| **Caso de uso recomendado** | Tráfico interno de alto rendimiento, enlaces WAN saturados, sedes con RAM limitada | Navegación corporativa LAN→WAN, pasarelas de correo SMTP, descargas de documentos |

---

## 2. Capas de Defensa Antimalware de FortiGuard, CDR y FortiSandbox

Un perfil antivirus moderno en FortiOS combina cinco capas progresivas diseñadas para neutralizar desde malware clásico conocido hasta amenazas *Zero-Day* sin firma previa:

1. **Bases de Firmas (Normal, Extended y Extreme):**
   - **Normal:** Firmas activas de malware detectado recientemente en estado salvaje (*in the wild*), optimizadas para equipos con menor memoria.
   - **Extended:** Añade virus históricos que aún circulan en redes heredadas o archivos adjuntos antiguos.
   - **Extreme:** Incluye la totalidad de firmas históricas y heurísticas agresivas (disponible únicamente en modelos con memoria suficiente y recomendado en entornos de alta seguridad).
2. **AI-Based Malware Detection (Machine Learning Local):** Integrado directamente en el motor de escaneo de FortiOS desde la versión 7.0+, evalúa miles de características estáticas de ejecutables Windows PE (secciones anómalas, entropía de empaquetadores, llamadas API sospechosas) mediante un modelo entrenado por FortiGuard Labs, bloqueando variantes polimórficas antes de que exista una firma específica.
3. **FortiGuard Outbreak Prevention (`outbreak-prevention`):** Consulta en tiempo real (mediante hash SHA-256 del archivo) los servicios en la nube de FortiGuard para detectar campañas masivas emergentes descubiertas minutos atrás, cerrando la ventana de exposición entre paquetes de actualización programados. Asimismo, puede consultar listas externas de hashes (**External Malware Blocklist**) mantenidas por el SOC.
4. **CDR — *Content Disarm & Reconstruction* (Exclusivo Proxy-Based):** En lugar de depender únicamente de detectar si una macro o script dentro de un archivo `.docx`, `.xlsx`, `.pptx` o `.pdf` es malicioso, **CDR parte del principio Zero-Trust**: extrae todo contenido activo (macros VBA, JavaScript en PDF, hipervínculos incrustados peligrosos, objetos OLE ejecutables) y reconstruye un documento limpio y perfectamente legible en milisegundos. Opcionalmente, conserva una copia original en cuarentena por si un analista necesita recuperarla.
5. **FortiSandbox (Cloud o Appliance On-Premise):** Cuando un archivo ejecutable o documento sospechoso supera los filtros estáticos sin coincidencia conocida, FortiGate envía una copia a **FortiSandbox** para su ejecución controlada en máquinas virtuales instrumentadas.
   - En modo asíncrono, el archivo pasa al usuario y, si se confirma malicioso segundos después, FortiGate recibe la firma dinámica y dispara alertas SOC / cuarentena en endpoints con FortiClient.
   - En modo síncrono (*Wait for Sandbox*), disponible en políticas Proxy para archivos pequeños/críticos, FortiGate retiene la entrega hasta recibir el veredicto limpio de FortiSandbox.

---

## 3. Control de Tamaño (`oversize-limit`) y Gestión de Memoria en `wad`

Uno de los conceptos más evaluados en certificación (FCP / NSE4) y más críticos en operación real es el parámetro **`oversize-limit`** dentro de `config firewall profile-protocol-options`.

- **¿Qué ocurre si un usuario descarga una imagen ISO de 4 GB?** Ningún firewall perimetral debe intentar almacenar 4 GB en memoria RAM para descomprimirlos y escanearlos, ya que agotaría la memoria provocando el modo *Conserve Mode* (donde el FortiGate deja de aceptar nuevas sesiones o desactiva inspección UTM).
- Por defecto, `oversize-limit` en HTTP suele estar en `10 MB` (ajustable según la RAM total del equipo).
- La acción **`oversize-log`** combinada con la configuración del perfil decide si el archivo que excede el umbral se deja pasar sin escanear (**`pass`**) o se bloquea (**`block`**). En entornos bancarios o de defensa suele bloquearse cualquier ejecutable que supere el umbral, mientras que en oficinas generales se permite `pass` para archivos multimedia/ISOs pero manteniendo un *File Filter* que prohíba ejecutables `.exe`/`.msi`/`.iso` por extensión y MIME/Magic-Byte real.

---

## 4. Configuración Completa en FortiOS CLI (Antivirus Proxy, CDR, Protocol Options y File Filter)

```fortigate
# 1. Definir limites de bufer y puertos por protocolo en profile-protocol-options
config firewall profile-protocol-options
    edit "PROTO_OPTS_CORP_10MB"
        set comment "Limites controlados de escaneo AV para proteger RAM de WAD"
        config http
            set ports 80
            set oversize-limit 10
            set uncompressed-oversize-limit 10
            set uncompressed-nest-limit 12
            set scan-bzip2 enable
        end
        config ftp
            set ports 21
            set oversize-limit 10
        end
        config smtp
            set ports 25
            set oversize-limit 20
        end
    next
end

# 2. Crear File Filter para bloquear tipos de archivo de alto riesgo por Magic Byte
config file-filter profile
    edit "FF_CORP_STRICT"
        set comment "Bloquear ejecutables, scripts y archivos cifrados peligrosos"
        set feature-set proxy
        set log enable
        set scan-archive-contents enable
        config rules
            edit "BLOCK_EXEC_SCRIPTS"
                set protocol http ftp smtp imap pop3
                set action block
                set direction any
                set file-type "exe" "bat" "ps1" "vbs" "js" "hta" "scr" "iso"
            next
            edit "BLOCK_ENCRYPTED_ARCHIVE"
                set protocol http smtp
                set action block
                set direction incoming
                set password-protected yes
            next
        end
    next
end

# 3. Configurar perfil Antivirus completo con AI ML, Outbreak Prevention y CDR
config antivirus profile
    edit "AV_CORP_STRICT"
        set comment "Perfil Proxy estricto con CDR y Outbreak Prevention"
        set feature-set proxy
        set scan-mode default
        set mobile-malware-db enable
        set use-extreme-db enable
        config http
            set av-scan block
            set outbreak-prevention block
            set content-disarm enable
            set quarantine enable
        end
        config ftp
            set av-scan block
            set outbreak-prevention block
            set quarantine enable
        end
        config smtp
            set av-scan block
            set outbreak-prevention block
            set quarantine enable
            set executables virus
        end
        config cifs
            set av-scan block
            set outbreak-prevention block
        end
        config content-disarm
            set office-macro enable
            set office-hylink enable
            set office-embed enable
            set office-dmta enable
            set pdf-javacode enable
            set pdf-embedfile enable
            set pdf-hyperlink enable
            set detect-only disable
            set error-action block
        end
    next
end

# 4. Aplicar en Politica de Firewall en modo Proxy con Deep Inspection
config firewall policy
    edit 20
        set name "LAN_WEB_AV_PROXY_STRICT"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        set srcaddr "LAN_CORP"
        set dstaddr "all"
        set schedule "always"
        set service "HTTP" "HTTPS" "FTP" "DNS"
        set inspection-mode proxy
        set utm-status enable
        set profile-protocol-options "PROTO_OPTS_CORP_10MB"
        set ssl-ssh-profile "DEEP_INSPECTION_CORP"
        set av-profile "AV_CORP_STRICT"
        set file-filter-profile "FF_CORP_STRICT"
        set logtraffic all
        set nat enable
    next
end
```

> **Nota crítica sobre `use-extreme-db` y `file-filter`:**
> - El **File Filter** inspecciona los *Magic Bytes* (cabecera binaria real del archivo, por ejemplo `4D 5A` para un `.exe` aunque haya sido renombrado a `.jpg`), no solo la extensión del nombre.
> - Bloquear archivos comprimidos protegidos con contraseña (`set password-protected yes`) impide una técnica clásica de evasión donde el atacante envía un `.zip` cifrado con clave en el cuerpo del correo para burlar cualquier motor AV perimetral.

---

## 5. Escenario Práctico Resuelto: Detección de Phishing con Macros y Prueba EICAR sobre HTTPS

Una empresa financiera reportó que varios analistas recibían facturas falsas en formato `.xlsm` (Excel con macros) descargadas desde enlaces HTTPS de servicios de almacenamiento en la nube. Aunque tenían Antivirus tradicional activado, el atacante generaba variantes recién compiladas cada hora sin firma conocida aún.

### Implementación y Validación Paso a Paso
1. **Habilitación de Deep Inspection + Modo Proxy:** Se verificó que la política LAN→WAN usara `set inspection-mode proxy` y `set ssl-ssh-profile "DEEP_INSPECTION_CORP"` para descifrar las descargas desde el almacenamiento en la nube.
2. **Activación de CDR (`content-disarm`):** En `AV_CORP_STRICT`, se habilitó `office-macro enable` y `detect-only disable`. Cuando un usuario descarga `Factura_2026.xlsm`, FortiGate desarma en memoria las macros VBA maliciosas y entrega un documento Excel sanitizado e inofensivo, registrando el evento `Content Disarmed` en los logs UTM sin impedir al empleado leer los datos de la hoja.
3. **Validación segura con firma EICAR:** Antes de liberar a producción, se descargó el archivo estándar de prueba **EICAR** (`X5O!P%@AP[4\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*`) tanto por `http://` como por `https://` desde un endpoint de prueba, confirmando en ambos casos la aparición instantánea de la página de bloqueo del FortiGate y el registro `action=blocked`, `virus=EICAR_TEST_FILE`.

---

## 6. Comandos de Verificación y Salidas Reales de Diagnóstico

```fortigate
# 1. Comprobar licencias FortiGuard AV y versiones exactas de bases de firmas e IA
FGT-CORE-01 # diagnose autoupdate versions

AV Engine
---------
Version: 6.00298
Contract Expiry Date: Thu Dec 31 2026
Last Update: Mon Dec 08 06:15:11 2026

Virus Definitions
---------
Version: 92.04112
Last Update: Mon Dec 08 06:15:11 2026

Extended set
---------
Version: 92.04112

AI/Machine Learning Malware Detection
---------
Version: 2.00419

# 2. Forzar actualización inmediata contra servidores FortiGuard
FGT-CORE-01 # execute update-now

# 3. Revisar estadísticas de escaneo AV (archivos escaneados, bloqueados, oversize, CDR)
FGT-CORE-01 # diagnose antivirus stats

HTTP scanned:          18432   infected:       7   oversized:     412   cdr:    34
HTTPS scanned:         96410   infected:      19   oversized:    1205   cdr:   118
SMTP scanned:           4102   infected:       4   oversized:      18   cdr:    11
Outbreak Prevention:   queries=12094  hits=3

# 4. Monitorear consumo de memoria del proceso proxy WAD y evitar Conserve Mode
FGT-CORE-01 # diagnose wad memory sum
Total WAD memory usage: 412.6 MB (14.2% of system RAM)

# 5. Comprobar estado global de memoria del sistema (alerta si > 82% Conserve Mode)
FGT-CORE-01 # diagnose hardware sysinfo conserve
memory conserve mode:                           off
total RAM:                                      3948 MB
memory used:                                    1682 MB (42% of total RAM)
memory freeable:                                390 MB
```

### Matriz de Capacidades Antivirus según Modo de Inspección
| Característica de Seguridad | Modo Flow-Based | Modo Proxy-Based | Dependencia Adicional |
| :--- | :--- | :--- | :--- |
| **Base de Firmas CPRL / Extreme** | Soportado | Soportado | Suscripción FortiGuard AV |
| **Heurística & AI Malware Detection** | Soportado | Soportado | Motor FortiGuard actualizado |
| **Outbreak Prevention (Hashes nube)** | Soportado | Soportado | Conectividad FortiGuard Cloud |
| **CDR (Content Disarm & Reconstruction)** | No disponible | **Soportado** (PDF/Office) | Requiere perfil `feature-set proxy` |
| **Cuarentena local / FortiAnalyzer** | Limitado | **Completo** | Disco SSD o FortiAnalyzer |
| **Retención hasta veredicto FortiSandbox** | Solo envío pasivo | **Inline Block (`sandbox-mode`)** | FortiSandbox Cloud o Appliance |
| **Escaneo de archivos HTTPS cifrados** | Requiere SSL Deep | Requiere SSL Deep | Sub-CA desplegada en clientes |

---

## Errores comunes y troubleshooting en producción

1. **El archivo de prueba EICAR sobre `https://` se descarga sin ser bloqueado:**
   - **Causa:** La política tiene asignado un perfil `certificate-inspection` en lugar de `deep-inspection`, o el sitio de prueba está incluido en una categoría/dirección exenta en `ssl-exempt`.
   - **Solución:** Asignar `DEEP_INSPECTION_CORP` en la política y validar en `diagnose wad session list` que la sesión figura como `action=deep-inspection`.
2. **Error al intentar activar `content-disarm` o `quarantine` en una política:**
   - **Causa:** La política de firewall está configurada en `set inspection-mode flow`. CDR y la cuarentena de archivos completos son funciones exclusivas del motor `proxy`.
   - **Solución:** Cambiar la política a `set inspection-mode proxy` y asegurar `set feature-set proxy` dentro del perfil antivirus.
3. **El FortiGate entra en *Conserve Mode* y bloquea o deja pasar tráfico sin escanear:**
   - **Causa:** Se elevó excesivamente el `oversize-limit` (por ejemplo, a `100 MB` o `200 MB`) en un firewall con poca RAM durante descargas simultáneas de actualizaciones pesadas.
   - **Solución:** Reducir `oversize-limit` en HTTP a `10–20 MB`, verificar `diagnose wad memory sum` y excluir de Deep Inspection dominios de actualizaciones masivas certificadas (Windows Update / Apple Updates / Linux mirrors) para liberar búferes de `wad`.
4. **Falsos positivos de CDR destruyendo macros legítimas de departamentos de Contabilidad/SAP:**
   - **Causa:** Hojas de cálculo internas o de proveedores bancarios requieren macros VBA firmadas para operar.
   - **Solución:** Clonar un perfil AV exclusivo sin `office-macro enable` (o con `detect-only enable`) aplicado únicamente a una política superior dirigida al grupo FSSO de Contabilidad hacia los destinos autorizados, manteniendo CDR estricto para el resto de la organización.

---

## Checklist de dominio y verificación rápida

- [ ] Definir explícitamente `set inspection-mode proxy` en políticas de navegación de usuarios y correo para habilitar **CDR**, cuarentena y páginas de reemplazo completas.
- [ ] Vincular **SSL Deep Inspection** en toda política con perfil Antivirus; sin descifrado TLS, el motor AV es ciego ante descargas HTTPS.
- [ ] Activar **Outbreak Prevention** y **AI-Based Malware Detection** para cubrir amenazas emergentes antes de la llegada de firmas estáticas.
- [ ] Ajustar `oversize-limit` en `profile-protocol-options` acorde a la RAM del modelo FortiGate (`10 MB` recomendado por defecto en HTTP).
- [ ] Añadir **File Filter** para bloquear archivos comprimidos protegidos por contraseña y ejecutables/scripts disfrazados mediante detección de *Magic Bytes*.
- [ ] Ejecutar pruebas periódicas con **EICAR** sobre HTTP y HTTPS verificando bloqueo efectivo y generación de logs hacia FortiAnalyzer.
- [ ] Monitorizar `diagnose hardware sysinfo conserve` y `diagnose autoupdate versions` para asegurar firmas actualizadas y salud de memoria de `wad`.
