# Seguridad de infraestructura: AAA y RBAC (Privilege Views)

## Objetivos
- Habilitar el modelo `aaa new-model` y la contraseña `enable secret` para administrar vistas basadas en roles (`Role-Based CLI`).
- Crear una vista restringida (`parser view OPER-L1`) que limite los comandos ejecutables por operadores de nivel 1.
- Permitir exclusivamente comandos seguros de diagnóstico (`show ip interface brief` y `ping`) dentro de la vista operativa.
- Validar la creación de vistas CLI y probar el cambio de contexto con `enable view`.

## Topología
```text
          +-------+
          |  R2   |
          |vios-l3|
          +-------+
         /         \
 Gi0/0  /           \ Gi0/0
+-------+           +-------+
|  R1   |===========|  R3   |
|vios-l3|   Gi0/1   |vios-l3|
+-------+           +-------+
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Rol |
| :--- | :--- | :--- | :--- |
| R1 | Gi0/0 / Lo0 | `10.18.1.1/30` | Router con RBAC (`parser view OPER-L1`) |
| R2 | Gi0/0 / Lo0 | `10.18.2.1/30` | Destino de pruebas `ping` |
| R3 | Gi0/0 / Lo0 | `10.18.3.1/30` | Nodo vecino de infraestructura |

## Tareas
1. Configura el direccionamiento IP base en `R1`, `R2` y `R3` para contar con interfaces activas verificables.
2. En `R1`, activa `aaa new-model` y configura una contraseña cifrada `enable secret ClassAdmin1!` (requisito obligatorio para acceder a la vista `root`).
3. Ingresa a `enable view` con credenciales de `root` y define `parser view OPER-L1` con secreto propio (`OperL1Pass!`).
4. Dentro de `OPER-L1`, autoriza únicamente los comandos EXEC `show ip interface brief` y `ping`.
5. Verifica la vista activa y comprueba que comandos de configuración (`configure terminal`) quedan bloqueados al operar dentro de `OPER-L1`.

## Verificación
- Ejecuta `show parser view` en `R1` para confirmar la existencia de `OPER-L1` o el nombre de la vista actual.
- Prueba ingresar mediante `enable view OPER-L1` y valida que `show ip interface brief` y `ping` funcionan mientras `show running-config` es rechazado.

## Preguntas de repaso
1. **¿Qué requisito previo exige Cisco IOS antes de crear un `parser view`?**  
   Debe estar configurado `aaa new-model` y existir una contraseña `enable secret` definida, ya que primero es necesario autenticarse en la vista `root` (`enable view`).
2. **¿Cómo se diferencia Role-Based CLI (`parser view`) de asignar niveles `privilege level 1-15` tradicionales?**  
   Las `parser views` ofrecen granularidad por comando exacto y no heredan automáticamente comandos de niveles inferiores, evitando brechas donde un nivel intermedio accede a comandos no deseados.
3. **¿Qué es una `superview` en RBAC de Cisco IOS?**  
   Es una vista contenedora que agrupa múltiples `parser views` individuales para combinar permisos sin duplicar listas de comandos.
