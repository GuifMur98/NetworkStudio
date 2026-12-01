# Listas de control de acceso extendidas

## Objetivos

- Diferenciar entre ACLs estándar (1-99, evalúan solo origen) y extendidas (100-199, evalúan origen, destino, protocolo y puertos).
- Configurar una ACL extendida nombrada con sintaxis moderna de Cisco IOS.
- Aplicar la regla de diseño recomendada por Cisco: *"Colocar las ACLs extendidas lo más cerca posible del origen del tráfico"*.
- Analizar el comportamiento del *implicit deny any* al final de toda lista.

## Topología

```text
[PC1 (192.168.1.10)] --- [ SW1 ] --- (Gi0/1 Inbound ACL) [   R1   ] (Gi0/0) --- [ SERVER (172.16.1.10) ]
[PC2 (192.168.1.20)] ---/
```

## Direccionamiento

| Dispositivo | Interfaz | IP | Rol |
|---|---|---|---|
| PC1 | Eth0 | 192.168.1.10/24 | Admin (Acceso Web + Ping) |
| PC2 | Eth0 | 192.168.1.20/24 | Usuario (Solo Acceso Web) |
| R1 | Gi0/1 | 192.168.1.1/24 | Gateway LAN |
| R1 | Gi0/0 | 172.16.1.1/24 | Enlace a Servidor |
| SERVER | Gi0/0 | 172.16.1.10/24 | Servidor Web |

## Tareas

### Tarea 1 — Creación de la ACL Extendida en R1
1. Ingresa a la configuración de la lista nombrada:
   - `ip access-list extended FILTRO_SERVIDORES`
2. Agrega las declaraciones:
   - `permit tcp 192.168.1.0 0.0.0.255 host 172.16.1.10 eq 80`
   - `permit tcp 192.168.1.0 0.0.0.255 host 172.16.1.10 eq 443`
   - `permit icmp host 192.168.1.10 host 172.16.1.10`
   - `deny ip any any log`

### Tarea 2 — Aplicación a la Interfaz
1. Aplica la ACL lo más cerca del origen para ahorrar recursos del router:
   - `interface GigabitEthernet0/1`
   - `ip access-group FILTRO_SERVIDORES in`

### Tarea 3 — Pruebas de Verificación
1. Ping desde PC1 a 172.16.1.10: Debe responder exitosamente.
2. Ping desde PC2 a 172.16.1.10: Debe fallar (descartado por la regla deny/implicit deny).

## Verificación

- `show access-lists FILTRO_SERVIDORES` para ver el conteo de paquetes coincidentes (*matches*).

## Preguntas de repaso

1. ¿Dónde se recomienda ubicar las ACLs estándar vs las ACLs extendidas?
   *ACLs estándar: lo más cerca posible del destino. ACLs extendidas: lo más cerca posible del origen.*
2. ¿Qué ocurre si un paquete no coincide con ninguna declaración explícita de una ACL?
   *Es descartado por el "Deny Any implícito" que existe automáticamente al final de toda ACL.*
3. ¿Cómo se calculan las wildcard masks empleadas en las ACLs?
   *Restando la máscara de subred de 255.255.255.255 (ej. 255.255.255.255 - 255.255.255.0 = 0.0.0.255).*
