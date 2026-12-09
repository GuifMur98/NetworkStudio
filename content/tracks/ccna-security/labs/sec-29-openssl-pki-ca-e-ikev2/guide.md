# PKI OpenSSL + IKEv2 RSA-Sig: Túnel IPSec Autenticado por Certificados

## Objetivos
- Crea una Autoridad Certificadora (CA) con OpenSSL en Linux, configura Trustpoints en R1 y R2 y establece un túnel IKEv2 autenticado mediante certificados RSA-Sig.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~50 min).
- Recursos recomendados en GNS3: **3 GB RAM**.

## Topología
**R1** (`vios-l3`), **R2** (`vios-l3`), **SW-CORE** (`vios-l2`), **CA-LINUX** (`noble-linux`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| R1 | `Gi0/0` | `10.0.100.1/24` | — |
| R2 | `Gi0/0` | `10.0.100.2/24` | — |
| CA-LINUX | `ens3` | `10.0.100.50/24` | — |

## Tareas
1. Asigna IPs en R1, R2 y CA-LINUX dentro de `10.0.100.0/24`.
2. Sincroniza el reloj y dominio (`ip domain name corp.local`) en R1 y R2 y genera llaves RSA 2048 (`crypto key generate rsa`).
3. Define `crypto pki trustpoint CORP-CA` en ambos routers y crea `crypto ikev2 profile IKEV2-PKI` con `authentication remote rsa-sig` y `authentication local rsa-sig`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **R1**: `show running-config | section crypto pki trustpoint` *(40 pts)*
- **R1**: `show running-config | section crypto ikev2 profile` *(30 pts)*
- **R2**: `show running-config | section crypto ikev2 profile` *(30 pts)*

## Preguntas de repaso
1. **¿Qué ventaja ofrece `authentication remote rsa-sig` en IKEv2 frente a `pre-share`?**
   - Permite autenticar pares mediante certificados digitales firmados por una CA de confianza, facilitando rotación, revocación (CRL/OCSP) y escalabilidad sin compartir secretos estáticos.
2. **¿Por qué es crítico sincronizar la hora (NTP/clock) en `R1`, `R2` y `CA-LINUX` al usar PKI?**
   - Todo certificado X.509 tiene un rango de validez temporal (`Not Before` / `Not After`); si el reloj del router está desfasado, rechazará certificados válidos.
3. **¿Qué diferencia hay entre `crypto pki authenticate` y `crypto pki enroll`?**
   - `authenticate` descarga e instala el certificado público de la CA raíz en el trustpoint; `enroll` envía la CSR del router para obtener su propio certificado firmado.
