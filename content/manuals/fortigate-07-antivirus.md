---
title: "FortiGate 07 · Antivirus, Inspección Flow-Based vs Proxy-Based y Sandbox"
order: 16
category: "Fortinet FortiGate"
description: "Protección contra malware en FortiOS: motores de inspección Flow y Proxy, firmas FortiGuard, heurística CDR (Content Disarm & Reconstruction) y Outbreak Prevention."
readTimeMinutes: 25
---

# Manual Técnico: Antivirus en FortiGate

## 1. Modos de Inspección de Seguridad: Flow vs Proxy

La arquitectura de inspección de FortiOS permite seleccionar por política o VDOM entre dos motores:

| Característica | Modo Flow-Based | Modo Proxy-Based |
| :--- | :--- | :--- |
| **Funcionamiento** | Analiza paquetes al vuelo según cruzan el firewall (baja latencia). | Reconstruye el archivo completo en memoria antes de enviarlo al cliente. |
| **Rendimiento** | Máximo throughput (acelerado por chips NP/SPU). | Mayor uso de RAM y latencia, pero máxima profundidad de análisis. |
| **Capacidades AV** | Escaneo tradicional de firmas en streaming. | Soporta **CDR** (limpieza de macros en Office/PDF), cuarantena y páginas de bloqueo completas. |

---

## 2. Configuración de Perfil Antivirus en CLI

```fortigate
config antivirus profile
    edit "AV_CORP_STRICT"
        set feature-set proxy
        config http
            set av-scan block
            set outbreak-prevention block
            set quarantine enable
        end
        config smtp
            set av-scan block
            set executables virus
        end
        set scan-mode default
        set mobile-malware-db enable
    next
end
```

---

## 3. Capas de Defensa Antimalware de FortiGuard

1. **Firmas Antivirus Estándar y Extendidas**: Detección exacta de hashes y patrones conocidos.
2. **Heurística y Machine Learning (AI-based)**: Detecta variantes polimórficas de ransomware y troyanos sin firma previa.
3. **Outbreak Prevention**: Consulta en la nube de FortiGuard las amenazas emergentes de última hora antes de que lleguen a la base de datos local.
4. **CDR (Content Disarm and Reconstruction)**: Desarma automáticamente código ejecutable activo, scripts y macros potencialmente maliciosas incrustadas en documentos PDF y Microsoft Office sin bloquear el archivo legítimo.

---

## 4. Prueba Segura y Diagnóstico (EICAR)

```fortigate
# Verificar versión de las bases de firmas AV y motor IPS
diagnose autoupdate versions

# Forzar actualización inmediata contra FortiGuard
execute update-now

# Consultar estadísticas del motor antivirus y detecciones
diagnose antivirus stats
```
