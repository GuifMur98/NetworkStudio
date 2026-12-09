# Seguridad de red local con firewalld y rich rules

## Objetivos
- Gestionar zonas de red y servicios permitidos en `firewalld` mediante `firewall-cmd`.
- Distinguir entre reglas en tiempo de ejecución (*runtime*) y reglas permanentes (`--permanent`).
- Aplicar recargas limpias (`--reload`) y comprender la estructura de *rich rules* para control granular por origen o tasa.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **GW1** (`vios-l3`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `GW1` (puerto `0` / `Gi0/0`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

## Tareas
1. Asegúrate de que el servicio `firewalld` esté habilitado y en ejecución en `SRV1`.
2. Habilita de forma permanente los servicios `http` y `ssh` en la zona `public` de `firewalld` utilizando `firewall-cmd --permanent` y aplica los cambios en la configuración activa mediante `--reload`.
3. Opcionalmente, inspecciona cómo bloquear tráfico de una IP específica con `--add-rich-rule` y verifica la zona activa completa.

## Verificación
Ejecuta **Evaluar Laboratorio** tras recargar el firewall; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `sudo firewall-cmd --list-services` — espera `http` y `ssh` *(100 pts)*

Para revisar toda la configuración activa de la zona predeterminada:
```bash
sudo firewall-cmd --list-all
```

## Preguntas de repaso
- **¿Qué ocurre si ejecutas `firewall-cmd --add-service=http` sin `--permanent` y luego reinicias o haces `--reload`?** La regla existe únicamente en memoria (*runtime*) y se pierde al recargar `firewalld` o reiniciar el equipo.
- **¿Cuál es la diferencia entre `--add-service=http` y `--add-port=80/tcp`?** `--add-service` utiliza la definición XML del servicio (`/usr/lib/firewalld/services/http.xml`), que puede agrupar múltiples puertos y módulos auxiliares (*helpers* de kernel), mientras que `--add-port` abre exclusivamente un puerto y protocolo explícitos.
- **¿Para qué se utilizan las *rich rules* en `firewalld`?** Permiten definir reglas complejas con filtros de dirección origen/destino, registro (`log`), limitación de tasa (`limit`) y acciones `accept`, `reject` o `drop` no expresables con simples servicios o puertos.
