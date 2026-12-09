# Auditoría de Contraseñas Offline: Identificación SHA-512, John/Hashcat y Política Segura

## Objetivos
- Configurar el segmento de auditoría de laboratorio entre **KALI-CRACK** y **AUTH-LINUX**.
- Generar hashes criptográficos **SHA-512** (`$6$`) de prueba en **KALI-CRACK** con `openssl passwd -6` e identificar su estructura modular (`$id$salt$digest`).
- Auditar la resistencia frente a diccionarios y reglas mutadoras mediante **John the Ripper** o **Hashcat** (modo `1800`).
- Aplicar endurecimiento de políticas de longitud mínima (`14` caracteres) y algoritmo robusto en **AUTH-LINUX**.

## Topología
Enlace punto a punto Ethernet entre **KALI-CRACK** (`noble-linux`, interfaz `ens3`) y **AUTH-LINUX** (`noble-linux`, interfaz `ens3`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| KALI-CRACK | `ens3` | `10.88.13.50/24` | — |
| AUTH-LINUX | `ens3` | `10.88.13.20/24` | — |

## Tareas
1. Configura la interfaz `ens3` en **KALI-CRACK** (`10.88.13.50/24`) y en **AUTH-LINUX** (`10.88.13.20/24`), validando conectividad ICMP mutua.
2. En **KALI-CRACK**, genera un archivo de muestra `/tmp/lab-hashes.txt` utilizando `openssl passwd -6` con una contraseña de laboratorio débil (por ejemplo, incluida en un diccionario local `/tmp/dict.txt`) y otra robusta. Inspecciona la estructura del hash `$6$` con `hashid` o analizando los delimitadores `$`, y ejecuta una auditoría offline controlada con `john` o `hashcat -m 1800` aplicando reglas.
3. En **AUTH-LINUX**, endurece la creación de futuras credenciales locales editando `/etc/login.defs` para establecer `PASS_MIN_LEN 14` y `ENCRYPT_METHOD SHA512` (o `YESCRYPT` si el módulo PAM lo soporta), y configura `minlen = 14` en `/etc/security/pwquality.conf`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar las configuraciones; el evaluador automático comprobará:
- **KALI-CRACK**: `grep -E '^\$6\$' /tmp/lab-hashes.txt` *(40 pts)* — verifica la generación del hash SHA-512 (`$6$`).
- **AUTH-LINUX**: `grep -E '^PASS_MIN_LEN' /etc/login.defs` *(30 pts)* — confirma `PASS_MIN_LEN 14`.
- **AUTH-LINUX**: `grep -E 'minlen' /etc/security/pwquality.conf` *(30 pts)* — confirma `minlen = 14`.

## Preguntas de repaso
1. **¿Qué representa cada campo en una cadena de hash Unix como `$6$saltrandom$digest...`?**
   *El prefijo `$6$` indica el algoritmo SHA-512 crypt, el segundo campo es el salt aleatorio único por usuario y el tercer campo es el resumen criptográfico derivado.*
2. **¿Por qué dos usuarios con la misma contraseña generan hashes distintos en `/etc/shadow`?**
   *Gracias al `salt` aleatorio incorporado antes de aplicar las rondas de hashing, lo que invalida el uso de tablas arcoíris precalculadas y obliga a evaluar cada hash de forma independiente.*
3. **¿Qué diferencia clave existe entre un ataque por diccionario con reglas (`best64.rule`) y uno de máscara (`-a 3`) en Hashcat?**
   *El diccionario con reglas transforma palabras reales conocidas (añadiendo dígitos, símbolos o mayúsculas), mientras que la máscara prueba combinaciones posicionales sobre conjuntos de caracteres (`?u`, `?l`, `?d`, `?s`).*
4. **¿Por qué las recomendaciones modernas prefieren `yescrypt` o `Argon2id` frente a `MD5` o `NTLM`?**
   *Porque son funciones de derivación lentas y memory-hard que penalizan severamente la paralelización masiva en GPUs, multiplicando el coste computacional de los ataques offline.*
