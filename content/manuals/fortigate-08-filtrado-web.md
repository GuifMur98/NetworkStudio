---
title: "FortiGate 08 · Filtrado Web (Web Filtering), Categorías FortiGuard y Static URL Filter"
order: 17
category: "Fortinet FortiGate"
description: "Control de navegación web en FortiOS: categorización FortiGuard en tiempo real, filtros estáticos con expresiones regulares (Regex), DNS Filter y SafeSearch."
readTimeMinutes: 25
---

# Manual Técnico: Filtrado Web en FortiGate

## 1. Arquitectura de Filtrado Web

FortiGate combina tres capas secuenciales para controlar la navegación corporativa:
1. **Static URL Filter**: Listas blancas/negras locales con comodines (`*.ejemplo.com`) o expresiones regulares evaluadas **antes** de consultar a FortiGuard.
2. **FortiGuard Category Based Filter**: Clasifica millones de sitios web en más de 90 categorías (Redes Sociales, Phishing, Malware, Streaming, Banca, etc.) mediante consultas UDP/HTTPS en tiempo real con caché local.
3. **Content Filtering & SafeSearch**: Bloqueo por palabras clave prohibidas e imposición automática de SafeSearch en Google, Bing y YouTube Restricted Mode.

---

## 2. Configuración de Perfil Web Filter en CLI

```fortigate
config webfilter urlfilter
    edit 1
        set name "LISTA_URL_CORP"
        config entries
            edit 1
                set url "*.sitio-bloqueado.com"
                set type wildcard
                set action block
            next
            edit 2
                set url "*.sitio-autorizado.com"
                set type wildcard
                set action exempt
            next
        end
    next
end

config webfilter profile
    edit "WF_CORP_STANDARD"
        config web
            set urlfilter-table 1
            set safe-search url
        end
        config ftgd-wf
            config filters
                edit 1
                    set category 26
                    set action block
                next
                edit 2
                    set category 61
                    set action block
                next
            end
        end
    next
end
```

---

## 3. Web Rating Overrides y DNS Filter

Si un sitio legítimo aparece mal categorizado o se desea forzar la categoría de un dominio específico:
- **Web Rating Override**: Permite reasignar manualmente una URL a una categoría permitida o de riesgo personalizado.
- **DNS Filter**: Actúa como complemento en el puerto UDP 53 inspeccionando consultas DNS antes de que ocurra la conexión TCP/HTTPS (ideal para tráfico DoH/DoT controlado o dispositivos IoT sin soporte de certificados).

---

## 4. Diagnóstico de Consultas FortiGuard

```fortigate
# Verificar conectividad y latencia hacia los servidores de categorización FortiGuard
diagnose debug rating

# Consultar qué categoría devuelve FortiGuard para una URL
diagnose webfilter fortiguard cache dump
```
