---
title: "Cracking de Hashes Offline: Hashid, Unshadow, John the Ripper y Hashcat"
order: 10
duration: 45
objectives:
  - "Identificar formatos criptográficos de hashes (`MD5`, `NTLM`, `SHA-512`, `yescrypt`, `bcrypt`, Kerberos TGS) mediante `hashid` y su estructura modular."
  - "Combinar `/etc/passwd` y `/etc/shadow` con `unshadow` para ejecutar auditorías offline controladas de contraseñas débiles."
  - "Comparar **John the Ripper** y **Hashcat** aplicando ataques por diccionario, reglas mutadoras (`best64.rule`) y máscaras posicionales, junto con controles Blue Team."
examTopics: ["OSCP Passwords", "KLCP Crypto"]
lab: "kali-12-cracking-hashes-john-hashcat"
quiz:
  - q: "¿Cuál es el código de modo (`-m`) correcto en **Hashcat** para auditar hashes Linux `SHA-512 crypt` identificados por el prefijo `$6$`?"
    options:
      - "`-m 0`"
      - "`-m 1800`"
      - "`-m 1000`"
      - "`-m 3200`"
    answer: 1
    explain: "En Hashcat, `1800` corresponde a sha512crypt (`$6$`), `0` a MD5, `1000` a NTLM y `3200` a bcrypt."
  - q: "¿Qué utilidad cumple el comando `unshadow /etc/passwd /etc/shadow > hashes.txt` antes de lanzar John the Ripper?"
    options:
      - "Descifra directamente las contraseñas en texto claro sin necesidad de diccionario."
      - "Envía los hashes por red al servidor de autenticación LDAP."
      - "Combina el nombre de usuario y metadatos de `/etc/passwd` con el hash real almacenado en `/etc/shadow` en un único archivo legible por `john`."
      - "Convierte los hashes `yescrypt` en formato NTLM de Windows."
    answer: 2
    explain: "`unshadow` une ambos ficheros por nombre de cuenta para que `john` muestre cada contraseña recuperada junto a su usuario correspondiente."
  - q: "¿Por qué el algoritmo moderno `yescrypt` (`$y$`) o `Argon2id` ofrece mayor resistencia frente a ataques offline con GPU que `MD5` o `NTLM`?"
    options:
      - "Porque emplean funciones lentas y dependientes de memoria (*memory-hard*) con *salt* único, reduciendo drásticamente los intentos por segundo en hardware paralelo."
      - "Porque comprimen el archivo `/etc/shadow` en formato ZIP con clave maestra."
      - "Porque omiten el uso de *salt* para acelerar la verificación en el kernel."
      - "Porque solo permiten contraseñas numéricas de seis dígitos."
    answer: 0
    explain: "Los algoritmos modernos combinan coste temporal configurable, uso intensivo de RAM y *salt* por usuario para frenar GPUs y ASICs."
  - q: "En un ataque con **Hashcat**, ¿qué indica la combinación de parámetros `-a 3 ?u?l?l?l?d?d?s`?"
    options:
      - "Un ataque híbrido que únicamente consulta tablas arcoíris en línea."
      - "Un ataque por diccionario usando exclusivamente el archivo `rockyou.txt`."
      - "Un ataque de reenvío Pass-the-Hash contra el puerto SMB 445."
      - "Un ataque de fuerza bruta por máscara que prueba una mayúscula, tres minúsculas, dos dígitos y un símbolo."
    answer: 3
    explain: "El modo `-a 3` activa máscaras posicionales: `?u` mayúsculas, `?l` minúsculas, `?d` dígitos y `?s` símbolos especiales."
---
## Para qué sirve este tema

Durante una auditoría autorizada o respuesta a incidentes, obtener un volcado de credenciales (respaldos de `/etc/shadow`, bases de datos o tickets Kerberos) rara vez expone contraseñas en texto claro, sino resúmenes criptográficos (*hashes*). Evaluar en modo **offline** qué cuentas emplean claves predecibles demuestra el riesgo real de escalada lateral y justifica adoptar algoritmos resistentes (*yescrypt* o *Argon2id*) junto con políticas de longitud que neutralicen ataques por diccionario y GPU.

## Identificación de formatos de hashes y extracción con Unshadow

Antes de auditar un hash debe identificarse el algoritmo exacto. En sistemas Unix, `/etc/shadow` sigue el estándar **Modular Crypt Format (MCF)** (`$id$salt$digest`), donde el prefijo inicial identifica la función criptográfica, el segundo segmento contiene el *salt* pseudoaleatorio y el tercero almacena el resumen derivado tras múltiples rondas iterativas. Cuando el archivo incluye campos bloqueados como `!` o `*` en lugar de un hash válido, significa que la cuenta no admite autenticación por contraseña local (por ejemplo, cuentas de servicio o acceso exclusivo mediante llave SSH).

```bash
# Identificar algoritmo probable y revisar modos equivalentes en Hashcat
hashid '$6$LabSalt1$9kX7...'
hashcat --example-hashes | grep -A 3 -E '1000|1800|3200|13100'

# Combinar usuarios y hashes Unix en un único fichero para John the Ripper
unshadow /tmp/passwd.bak /tmp/shadow.bak > /tmp/unix_hashes.txt
head -n 3 /tmp/unix_hashes.txt
```

La siguiente tabla resume los algoritmos más habituales en OSCP/KLCP y auditorías reales, comparando su representación típica, código en Hashcat y resistencia frente a hardware paralelo moderno:

| Algoritmo / Formato | Prefijo o estructura | Modo Hashcat (`-m`) | Velocidad en GPU y resistencia |
| :--- | :--- | :--- | :--- |
| **MD5 (raw)** | 32 caracteres hexadecimales sin *salt* | `0` | Extremadamente rápida; obsoleta |
| **NTLM (Windows SAM/AD)** | 32 caracteres hexadecimales (`MD4` UTF-16LE) | `1000` | Muy rápida y sin *salt*; expuesta a *Pass-the-Hash* |
| **Kerberos 5 TGS-REP** | `$krb5tgs$23$*usuario$dominio$spn*...` | `13100` | Media-alta cuando usa cifrado heredado `RC4-HMAC` |
| **SHA-512 crypt** | `$6$salt$hash...` (86 caracteres Base64) | `1800` | Moderada (5,000 rondas); vulnerable ante diccionarios débiles |
| **bcrypt** | `$2a$` / `$2b$` / `$2y$` + factor de coste (`$10$`) | `3200` | Lenta por diseño; muy costosa para fuerza bruta |
| **yescrypt** | `$y$j9T$salt$hash...` (Debian 12 / Ubuntu 24) | Usar `john` (`libcrypt`) | Muy lenta y *memory-hard*; alta resistencia frente a GPU |

## John the Ripper frente a Hashcat: diccionarios, reglas y máscaras

**John the Ripper** (*Jumbo*) y **Hashcat** son los motores de referencia en Kali Linux. John destaca por su detección automática de formatos, integración con `unshadow` y soporte vía `libcrypt` para algoritmos del sistema como `yescrypt`. **Hashcat** sobresale al exprimir GPUs mediante OpenCL/CUDA en algoritmos paralelizables como `NTLM`, `MD5`, `SHA-512` o tickets Kerberos.

| Criterio operativo | John the Ripper (`john`) | Hashcat (`hashcat`) | Cuándo elegir cada uno |
| :--- | :--- | :--- | :--- |
| **Detección automática** | Detecta formatos sin indicar código | Exige especificar `-m MODO` exacto | John agiliza análisis rápidos heterogéneos |
| **Aceleración GPU** | Soporte parcial (OpenCL en Jumbo) | Motor nativo optimizado multi-GPU | Hashcat domina en auditorías intensivas con diccionario |
| **Reglas mutadoras** | `--rules=Single` / `--rules=Best64` | `-r /usr/share/hashcat/rules/best64.rule` | Ambos añaden dígitos, mayúsculas y símbolos a diccionarios |
| **Consulta de resultados** | `john --show hashes.txt` | `hashcat -m 1800 hashes.txt --show` | Guardan aciertos en `john.pot` o `hashcat.potfile` |

La estrategia más efectiva combina **diccionarios acotados con reglas mutadoras** (`best64.rule`) para reproducir hábitos humanos habituales (`Verano2026!`), complementada con **máscaras posicionales** (`-a 3`) cuando se conoce la longitud fija impuesta por una política heredada.

```bash
# Auditoría por diccionario con reglas mutadoras en Hashcat sobre SHA-512 (-m 1800)
hashcat -m 1800 -a 0 /tmp/lab-hashes.txt /usr/share/wordlists/rockyou.txt \
  -r /usr/share/hashcat/rules/best64.rule

# Ataque por máscara posicional (-a 3): 1 mayúscula, 5 minúsculas, 2 dígitos
hashcat -m 1000 -a 3 /tmp/ntlm_hashes.txt ?u?l?l?l?l?l?d?d

# Flujo equivalente en John the Ripper y consulta de credenciales recuperadas
john --format=sha512crypt --wordlist=/tmp/dict.txt --rules /tmp/lab-hashes.txt
john --show /tmp/lab-hashes.txt
```

## Estrategia Blue Team: longitud, salting y hashing lento

Las pruebas offline demuestran por qué exigir cambios frecuentes de claves cortas fracasa: empuja al usuario a patrones predecibles que `best64.rule` resuelve en segundos. Las guías **NIST SP 800-63B** y **CIS** recomiendan tres controles:

1. **Longitud mínima elevada:** exigir **14 o más caracteres** mediante frases de paso (*passphrases*) en `/etc/login.defs` y PAM `pwquality`, bloqueando claves filtradas en brechas públicas.
2. **Salting único por cuenta:** un *salt* aleatorio de al menos 128 bits inutiliza tablas arcoíris y obliga a evaluar cada usuario por separado.
3. **Hashing lento y *memory-hard*:** emplear **yescrypt** en Linux modernos o **Argon2id** en aplicaciones web en lugar de `MD5` o `SHA-256` sin iteraciones, protegiendo además LSASS en Windows mediante *Credential Guard*.

```text
# Endurecimiento recomendado en servidor Linux (/etc/login.defs y pwquality.conf)
ENCRYPT_METHOD YESCRYPT
PASS_MIN_LEN   14
# En /etc/security/pwquality.conf:
minlen = 14
```

## Errores comunes

- **Lanzar fuerza bruta pura (`?a?a...`) de 10+ posiciones:** el espacio de búsqueda supera cualquier capacidad práctica; usa siempre diccionarios contextualizados y reglas.
- **Incluir nombres de usuario en archivos para Hashcat sin añadir `--username`:** provoca errores de longitud (*Line-length exception*).
- **Confundir `SHA-512` puro (`-m 1700`) con `SHA-512 crypt` de `/etc/shadow` (`-m 1800`):** si el modo no coincide con `$6$`, Hashcat descarta las líneas.
- **Dejar ficheros temporales `/tmp/unshadow.txt` o `.potfile` en sistemas compartidos tras la auditoría.**

## Checklist antes de avanzar

- [ ] Identificar prefijos MCF (`$1$`, `$5$`, `$6$`, `$y$`, `$2b$`) y formatos Windows/Kerberos con `hashid`.
- [ ] Unir `/etc/passwd` y `/etc/shadow` mediante `unshadow` antes de auditar con John the Ripper.
- [ ] Ejecutar pruebas controladas en **Hashcat** con diccionario (`-a 0`), reglas (`best64.rule`) y máscaras (`-a 3`).
- [ ] Consultar aciertos almacenados mediante `--show` y limpiar archivos temporales al concluir.
- [ ] Aplicar políticas defensivas (`PASS_MIN_LEN 14`, `pwquality`, *yescrypt*/Argon2id) en servidores Linux.
