# Security Fabric Integrador: Root FGT, Downstream FGT y FortiAnalyzer

## Objetivos
- Unifica FGT-ROOT, FGT-BRANCH y FAZ1 bajo un dominio Fortinet Security Fabric (CSF) compartido con telemetría activa.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~50 min).
- Recursos recomendados en GNS3: **5 – 6 GB RAM (2x FortiGate + FortiAnalyzer)**.

## Topología
**FGT-ROOT** (`fortigate`), **FAZ1** (`fortianalyzer`), **FGT-BRANCH** (`fortigate`), **SW-CORE** (`vios-l2`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FGT-ROOT | `port1` | `10.100.0.1/24` | — |
| FAZ1 | `port1` | `10.100.0.20/24` | — |
| FGT-BRANCH | `port1` | `10.100.0.2/24` | — |

## Tareas
1. Habilita `allowaccess ping https ssh fabric` en port1 de FGT-ROOT y FGT-BRANCH.
2. Registra ambos firewalls en FAZ1 (`10.100.0.20`) dentro de `config log fortianalyzer setting`.
3. Configura `config system csf` en FGT-ROOT como grupo `FABRIC-CORP` (`upstream` vacío = Root).
4. Configura `config system csf` en FGT-BRANCH apuntando a `set upstream 10.100.0.1`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **FGT-ROOT**: `show system csf` *(35 pts)*
- **FGT-BRANCH**: `show system csf` *(35 pts)*
- **FGT-ROOT**: `show log fortianalyzer setting` *(30 pts)*

## Preguntas de repaso

- **¿Por qué es requisito habilitar `fabric` dentro de `allowaccess` en `port1` de `FGT-ROOT` y `FGT-BRANCH`?**
  Porque la telemetría de Fortinet Security Fabric (CSF) utiliza el puerto TCP/8013 en la interfaz de interconexión para autenticar nodos, intercambiar topología, sincronizar objetos y propagar acciones de respuesta automatizada.
- **¿Cómo determina FortiOS qué dispositivo actúa como Root del Security Fabric y cuáles como Downstream?**
  En `FGT-ROOT` se configura `config system csf` con `status enable` y `group-name "FABRIC-CORP"` sin definir un `upstream` (convirtiéndolo en la raíz), mientras que en `FGT-BRANCH` se apunta `set upstream 10.100.0.1` hacia el Root.
- **¿Por qué todos los miembros del Security Fabric deben reportar hacia un mismo FortiAnalyzer (`10.100.0.20`)?**
  Porque FortiAnalyzer actúa como repositorio central de logs y telemetría para todo el Fabric, permitiendo que la vista unificada de topología y los *Automation Stitches* en `FGT-ROOT` correlacionen incidentes de todos los firewalls downstream.
- **¿Qué comando permite verificar desde CLI el árbol de dispositivos conectados y autorizados dentro del Security Fabric?**
  `diagnose sys csf upstream` y `diagnose sys csf neighbor list` muestran respectivamente el estado hacia el nodo raíz y los dispositivos downstream conectados y autorizados.
