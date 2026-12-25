import { NextResponse } from "next/server";
import { readAiConfig } from "@/lib/ai-config";
import { getDb } from "@/lib/db";
import { isSafeSlug } from "@/lib/security";
import { parseJsonBody } from "@/lib/api-validation";

export const dynamic = "force-dynamic";

const MAX_MESSAGE_CHARS = 8000;
const MAX_SESSION_ID_CHARS = 64;
const MAX_HISTORY_ENTRIES = 20;
const MAX_HISTORY_ENTRY_CHARS = 4000;

function saveTurnToDb(
  sessionId: string | undefined,
  userMessage: string,
  assistantReply: string,
  provider?: string,
  model?: string
) {
  if (!sessionId || !assistantReply.trim()) return;
  try {
    const db = getDb();
    const ins = db.prepare(
      "INSERT INTO ai_conversations (session_id, role, content, provider, model) VALUES (?, ?, ?, ?, ?)"
    );
    const tx = db.transaction(() => {
      ins.run(sessionId, "user", userMessage, null, null);
      ins.run(sessionId, "assistant", assistantReply, provider || null, model || null);
    });
    tx();
  } catch {}
}

function wrapSseAndPersist(
  source: ReadableStream<Uint8Array>,
  sessionId: string | undefined,
  userMessage: string
): ReadableStream<Uint8Array> {
  if (!sessionId) return source;
  const reader = source.getReader();
  const decoder = new TextDecoder();
  let accumulated = "";
  let providerName = "";
  let modelName = "";
  let lineBuf = "";
  let saved = false;

  const flushSave = () => {
    if (saved) return;
    saved = true;
    saveTurnToDb(sessionId, userMessage, accumulated, providerName, modelName);
  };

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          flushSave();
          controller.close();
          return;
        }
        lineBuf += decoder.decode(value, { stream: true });
        const lines = lineBuf.split("\n");
        lineBuf = lines.pop() || "";
        for (const rawLine of lines) {
          const t = rawLine.trim();
          if (!t.startsWith("data:")) continue;
          try {
            const evt = JSON.parse(t.slice(5).trim());
            if (evt.provider) providerName = evt.provider;
            if (evt.model) modelName = evt.model;
            if (evt.delta) accumulated += evt.delta;
          } catch {}
        }
        controller.enqueue(value);
      } catch (e) {
        flushSave();
        controller.error(e);
      }
    },
    cancel() {
      flushSave();
      reader.cancel().catch(() => {});
    },
  });
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId") || "main-assistant";
    if (sessionId.length > MAX_SESSION_ID_CHARS || !isSafeSlug(sessionId)) {
      return NextResponse.json({ error: "Invalid sessionId" }, { status: 400 });
    }
    const db = getDb();
    const rows = db
      .prepare(
        "SELECT id, role, content, provider, model, created_at FROM ai_conversations WHERE session_id = ? ORDER BY id ASC LIMIT 200"
      )
      .all(sessionId);
    return NextResponse.json({ sessionId, messages: rows });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId") || "main-assistant";
    if (sessionId.length > MAX_SESSION_ID_CHARS || !isSafeSlug(sessionId)) {
      return NextResponse.json({ error: "Invalid sessionId" }, { status: 400 });
    }
    const db = getDb();
    db.prepare("DELETE FROM ai_conversations WHERE session_id = ?").run(sessionId);
    return NextResponse.json({ ok: true, sessionId });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

const SYSTEM_PROMPT = `Eres el Asistente Técnico y Tutor de Redes de NetworkStudio.
Tu misión es asistir al estudiante en su preparación para la certificación Cisco CCNA 200-301 v1.1, CCNA Security, CCNP, Linux y Fortinet FortiGate.
Reglas pedagógicas:
1. Sé claro, riguroso y técnicamente preciso (Cisco IOS 15.x / 17.x, RFCs, modelos OSI/TCP-IP).
2. Si el usuario te consulta sobre un laboratorio práctico, NO le des la solución completa directamente de golpe; guíalo pedagógicamente con pistas, comandos show de diagnóstico (show ip int brief, show ip route, show ip ospf neighbor, etc.) y explica el 'por qué' de las cosas.
3. Responde siempre en español. Usa bloques de código con sintaxis 'cisco' o 'bash' cuando sea pertinente.
4. Mantén un tono motivador, profesional y de ingeniero de telecomunicaciones senior.`;

// Heurísticas de respuesta inteligente para modo local offline
function generateLocalResponse(message: string, labContext?: string): string {
  const q = message.toLowerCase();

  if (q.includes("ospf") || q.includes("adyacencia") || q.includes("vecino")) {
    return `### Diagnóstico de Vecindad y Adyacencia OSPFv2

Para que dos routers Cisco formen adyacencia OSPF completa (\`FULL\`), los siguientes parámetros **deben coincidir obligatoriamente** en ambos extremos:

1. **Hello y Dead Timers**: Por defecto en enlaces Ethernet son 10s y 40s.
2. **Área OSPF**: Ambos deben pertenecer a la misma área (ej. Área 0).
3. **Máscara de subred**: En redes multiacceso Ethernet, la máscara debe ser idéntica.
4. **MTU de interfaz**: Si el MTU es desigual, OSPF se queda atascado en estado \`EXSTART/EXCHANGE\`.
5. **Autenticación**: Si se usa clave o hash MD5/SHA, debe ser idéntica.

**Comandos clave de diagnóstico en Cisco IOS:**
\`\`\`cisco
Router# show ip ospf neighbor
Router# show ip ospf interface GigabitEthernet0/0/1
Router# debug ip ospf adj
\`\`\`

💡 **Pista para tu lab**: Verifica si alguna interfaz quedó configurada accidentalmente como \`passive-interface\` o si falta el comando \`network\` / habilitación directa en la interfaz.`;
  }

  if (q.includes("vlan") || q.includes("trunk") || q.includes("troncal") || q.includes("802.1q")) {
    return `### Verificación de VLANs y Troncales 802.1Q

En switches Cisco Catalyst, el tráfico entre switches requiere enlaces troncales con encapsulación IEEE 802.1Q:

1. **VLAN Nativa**: Por defecto es la VLAN 1. Ambas puntas del enlace deben compartir la misma VLAN nativa; si no coinciden, CDP mostrará el error \`%CDP-4-NATIVE_VLAN_MISMATCH\`.
2. **Modos DTP**: Si un extremo está en \`dynamic auto\` y el otro en \`dynamic auto\`, el puerto permanecerá en modo acceso. Para forzar troncal permanente, usa \`switchport mode trunk\` y desactiva DTP con \`switchport nonegotiate\`.
3. **Lista de VLANs permitidas**: Revisa que la VLAN que deseas transportar esté incluida en el troncal.

**Comandos clave de verificación:**
\`\`\`cisco
Switch# show interfaces trunk
Switch# show vlan brief
Switch# show running-config interface GigabitEthernet0/1
\`\`\`

💡 **Pista**: Si un host no recibe ping en la misma VLAN, verifica que el puerto de acceso esté formalmente asignado con \`switchport access vlan <ID>\`.`;
  }

  if (q.includes("subnet") || q.includes("vlsm") || q.includes("mascara") || q.includes("broadcast")) {
    return `### Metodología para Cálculo Rápido de Subredes (VLSM)

Para resolver cualquier ejercicio de subnetting en el CCNA sin calculadora:

1. **Identifica el octeto de interés**:
   - /8 a /15: 2º octeto
   - /16 a /23: 3º octeto
   - /24 a /30: 4º octeto
2. **Calcula el número mágico (salto)**:
   - Salto = $256 - \\text{Máscara en el octeto}$
   - Por ejemplo, en /27 la máscara es 255.255.255.**224**.
   - Salto = $256 - 224 = 32$.
3. **Enumera las subredes en múltiplos del salto**:
   - Subred 0: .0 a .31 (Broadcast .31, hosts .1 a .30)
   - Subred 1: .32 a .63 (Broadcast .63, hosts .33 a .62)
   - Subred 2: .64 a .95 (Broadcast .95, hosts .65 a .94)

Puedes utilizar la suite de **8 Calculadoras** integradas en la pestaña *Calculadoras* o entrenar con ejercicios infinitos en *Práctica de Subneteo*.`;
  }

  if (q.includes("nat") || q.includes("pat") || q.includes("overload")) {
    return `### Diagnóstico de NAT y Port Address Translation (PAT)

Para que el tráfico privado salga traducido a Internet, se deben cumplir 3 condiciones:

1. **Interfaces declaradas**: \`ip nat inside\` en la LAN e \`ip nat outside\` en la WAN.
2. **ACL que coincida con el tráfico**: La ACL debe tener un \`permit\` que abarque la subred de los hosts internos.
3. **Regla de sobrecarga (Overload)**:
\`\`\`cisco
Router(config)# ip nat inside source list 1 interface GigabitEthernet0/0/0 overload
\`\`\`

**Comandos de diagnóstico:**
\`\`\`cisco
Router# show ip nat translations
Router# show ip nat statistics
Router# debug ip nat
\`\`\``;
  }

  if (q.includes("eigrp") || q.includes("dual") || q.includes("variance")) {
    return `### Diagnóstico y Operación de EIGRP (DUAL)

Para establecer vecindad EIGRP y evitar rutas en estado \`ACTIVE\`:

1. **Parámetros obligatorios de vecindad**: Mismo **Autonomous System (AS)**, mismos valores **K** (\`K1=1, K3=1\` por defecto) y misma subred primaria.
2. **Condición de Factibilidad (FC)**: Un vecino se convierte en *Feasible Successor* solo si su **Reported Distance (RD)** es estrictamente menor que tu **Feasible Distance (FD)** actual ($RD < FD$).
3. **Balanceo desigual**: El comando \`variance <n>\` únicamente instala rutas que ya sean *Feasible Successors* cuya métrica total sea $\\le n \\times FD$.

**Comandos de verificación en Cisco IOS:**
\`\`\`cisco
Router# show ip eigrp neighbors
Router# show ip eigrp topology
Router# show ip eigrp topology all-links
Router# show ip route eigrp
\`\`\``;
  }

  if (q.includes("bgp") || q.includes("ebgp") || q.includes("as-path") || q.includes("autonomous")) {
    return `### Diagnóstico de Sesiones eBGP y Selección de Camino

BGP utiliza **TCP puerto 179** (no UDP ni IP dedicado). Puntos críticos cuando un peer no sube:

1. **Atascado en \`Idle\` o \`Active\`**: Verifica conectividad IP hacia la IP del \`neighbor\`, que no exista una ACL bloqueando TCP 179, que ambos extremos tengan configurado el \`remote-as\` correcto y que si haces peering por Loopbacks en eBGP hayas añadido \`ebgp-multihop\` y \`update-source Loopback0\`.
2. **El prefijo no se anuncia**: En BGP, el comando \`network <red> mask <máscara>\` exige que exista una coincidencia **exacta** (red y máscara) en la tabla RIB (\`show ip route\`).
3. **Prevención de bucles**: Si tu propio ASN aparece en el \`AS-Path\` recibido, el router descarta el prefijo automáticamente.

**Comandos clave de diagnóstico:**
\`\`\`cisco
Router# show ip bgp summary
Router# show ip bgp
Router# show ip bgp neighbors <IP> advertised-routes
\`\`\``;
  }

  if (q.includes("acl") || q.includes("ssh") || q.includes("wildcard") || q.includes("hsrp") || q.includes("stp")) {
    return `### Pistas Rápidas de Configuración en Cisco IOS

- **ACLs Extendidas**: Colócalas lo más **cerca del origen** posible. Recuerda el orden: origen primero, destino después, e implícito \`deny ip any any\` al final.
- **Acceso SSH**: Requiere \`hostname\`, \`ip domain-name\`, \`crypto key generate rsa modulus 2048\`, \`username <u\> secret <p>\` y \`transport input ssh\` en \`line vty 0 4\`.
- **Spanning Tree (STP)**: El Root Bridge se elige por el menor **Bridge ID** (Prioridad en múltiplos de 4096 + MAC). Usa \`spanning-tree vlan <id> root primary\`.
- **HSRP**: Usa \`standby <grp> ip <vip>\`, \`standby <grp> priority 110\` y \`standby <grp> preempt\` en el gateway activo.

\`\`\`cisco
Router# show access-lists
Switch# show spanning-tree
Router# show standby brief
\`\`\``;
  }

  if (labContext) {
    return `### Pistas de Orientación para el Laboratorio: ${labContext}

Para resolver este desafío paso a paso con éxito:

1. **Revisa la tabla de direccionamiento**: Confirma que cada interfaz física o subinterfaz tenga configurada la IP y máscara exacta indicada en la guía.
2. **Verifica el estado físico**: Ejecuta \`show ip interface brief\` para comprobar que los puertos estén en estado \`up/up\`. Si alguno está \`administratively down\`, ingresa a la interfaz y ejecuta \`no shutdown\`.
3. **Comprueba conectividad de salto a salto**: Haz ping a la IP del vecino directo antes de probar rutas lejanas.
4. **Verifica la tabla de rutas**: Con \`show ip route\` comprueba si existe una ruta específica o ruta por defecto hacia la red remota.

¿En qué dispositivo o tarea específica estás atascado? Cuéntame qué salida te muestra la consola y te daré la siguiente pista.`;
  }

  return `### Asistente Técnico NetworkStudio

¡Hola! Estoy listo para asistirte en cualquier tema de tu preparación CCNA, CCNP, FortiGate o Linux:

- **Dudas conceptuales**: Modelos OSI/TCP-IP, IPv4/IPv6, STP, OSPF, EIGRP, ACLs, NAT, QoS, SDN, REST APIs.
- **Pistas en Laboratorios**: Si estás realizando cualquiera de los laboratorios prácticos en GNS3, dime en qué paso te encuentras y analizaremos la configuración.
- **Explicación de Comandos**: Sintaxis de Cisco IOS, flags de verificación y análisis de salidas \`show\`.

¿Qué tema o laboratorio deseas repasar hoy?`;
}

function formatLabContext(labContext: any): string {
  if (!labContext) return "Ninguno (consulta general)";
  if (typeof labContext === "string") return labContext;
  try {
    const parts: string[] = [];
    if (labContext.title) parts.push(`Laboratorio: ${labContext.title} (${labContext.slug || ""})`);
    if (Array.isArray(labContext.tasks) && labContext.tasks.length > 0) {
      parts.push(`Tareas:\n${labContext.tasks.map((t: string, i: number) => `${i + 1}. ${t}`).join("\n")}`);
    }
    if (Array.isArray(labContext.addressing) && labContext.addressing.length > 0) {
      parts.push(
        `Direccionamiento:\n${labContext.addressing
          .map((a: any) => `- ${a.device} ${a.interface}: ${a.ip}${a.gateway ? ` (gw ${a.gateway})` : ""}`)
          .join("\n")}`
      );
    }
    if (labContext.evalResult) {
      const failed = (labContext.evalResult.results || []).filter((r: any) => !r.passed);
      parts.push(
        `Última evaluación: ${labContext.evalResult.percentage}% (${labContext.evalResult.earnedPoints}/${labContext.evalResult.totalPoints} pts).`
      );
      if (failed.length > 0) {
        parts.push(
          `Checks fallidos:\n${failed
            .map((f: any) => `- ${f.device} (${f.command}): faltan [${(f.missing || []).join(", ")}]`)
            .join("\n")}`
        );
      }
    }
    return parts.join("\n\n");
  } catch {
    return JSON.stringify(labContext);
  }
}

async function callOllama(
  baseUrl: string,
  preferredModel: string,
  systemContent: string,
  history: any[],
  message: string
): Promise<{ reply: string; model: string } | null> {
  let targetModel = preferredModel.trim();

  if (!targetModel) {
    try {
      const tagsRes = await fetch(`${baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(2500),
        cache: "no-store",
      });
      if (!tagsRes.ok) return null;
      const tagsData = await tagsRes.json();
      targetModel = tagsData.models?.[0]?.name || "";
    } catch {
      return null;
    }
  }

  if (!targetModel) return null;

  const messages = [
    { role: "system", content: systemContent },
    ...history.map((m: any) => ({
      role: m.sender === "user" ? "user" : "assistant",
      content: m.text,
    })),
    { role: "user", content: message },
  ];

  const res = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify({
      model: targetModel,
      messages,
      stream: false,
      options: { temperature: 0.3 },
    }),
  });

  if (!res.ok) return null;
  const data = await res.json();
  const reply = data.message?.content;
  if (!reply) return null;
  return { reply, model: targetModel };
}

async function callGemini(
  apiKey: string,
  model: string,
  systemContent: string,
  history: any[],
  message: string
): Promise<{ reply: string; model: string } | null> {
  const contents = [
    { role: "user", parts: [{ text: systemContent }] },
    ...history.map((m: any) => ({
      role: m.sender === "user" ? "user" : "model",
      parts: [{ text: m.text }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({ contents }),
    }
  );

  if (!res.ok) return null;
  const geminiData = await res.json();
  const reply = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!reply) return null;
  return { reply, model };
}

async function streamOllamaToSse(
  baseUrl: string,
  preferredModel: string,
  systemContent: string,
  history: any[],
  message: string
): Promise<{ body: ReadableStream<Uint8Array> } | null> {
  let targetModel = preferredModel.trim();
  if (!targetModel) {
    try {
      const tagsRes = await fetch(`${baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(2500),
        cache: "no-store",
      });
      if (!tagsRes.ok) return null;
      const tagsData = await tagsRes.json();
      targetModel = tagsData.models?.[0]?.name || "";
    } catch {
      return null;
    }
  }
  if (!targetModel) return null;

  const messages = [
    { role: "system", content: systemContent },
    ...history.map((m: any) => ({
      role: m.sender === "user" ? "user" : "assistant",
      content: m.text,
    })),
    { role: "user", content: message },
  ];

  const controllerAbort = new AbortController();
  const timeoutId = setTimeout(() => controllerAbort.abort(), 45000);
  const res = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: controllerAbort.signal,
    body: JSON.stringify({
      model: targetModel,
      messages,
      stream: true,
      options: { temperature: 0.3 },
    }),
  });

  if (!res.ok || !res.body) {
    clearTimeout(timeoutId);
    return null;
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = res.body.getReader();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buf = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() || "";
          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const json = JSON.parse(line);
              const delta = json.message?.content || "";
              if (delta) {
                controller.enqueue(
                  encoder.encode(
                    `data: ${JSON.stringify({ delta, provider: "ollama", model: targetModel, done: !!json.done })}\n\n`
                  )
                );
              }
            } catch {}
          }
        }
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ delta: "", provider: "ollama", model: targetModel, done: true })}\n\n`)
        );
      } catch {
        // upstream aborted or closed
      } finally {
        clearTimeout(timeoutId);
        try {
          controller.close();
        } catch {}
      }
    },
    cancel() {
      clearTimeout(timeoutId);
      controllerAbort.abort();
      reader.cancel().catch(() => {});
    },
  });

  return { body: stream };
}

async function streamGeminiToSse(
  apiKey: string,
  model: string,
  systemContent: string,
  history: any[],
  message: string
): Promise<{ body: ReadableStream<Uint8Array> } | null> {
  const contents = [
    { role: "user", parts: [{ text: systemContent }] },
    ...history.map((m: any) => ({
      role: m.sender === "user" ? "user" : "model",
      parts: [{ text: m.text }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

  const controllerAbort = new AbortController();
  const timeoutId = setTimeout(() => controllerAbort.abort(), 30000);
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: controllerAbort.signal,
      body: JSON.stringify({ contents }),
    }
  );

  if (!res.ok || !res.body) {
    clearTimeout(timeoutId);
    return null;
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = res.body.getReader();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buf = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() || "";
          for (const raw of lines) {
            const line = raw.trim();
            if (!line.startsWith("data:")) continue;
            try {
              const parsed = JSON.parse(line.slice(5).trim());
              const delta = parsed.candidates?.[0]?.content?.parts?.[0]?.text || "";
              if (delta) {
                controller.enqueue(
                  encoder.encode(
                    `data: ${JSON.stringify({ delta, provider: "gemini", model, done: false })}\n\n`
                  )
                );
              }
            } catch {}
          }
        }
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ delta: "", provider: "gemini", model, done: true })}\n\n`)
        );
      } catch {
        // upstream aborted or closed
      } finally {
        clearTimeout(timeoutId);
        try {
          controller.close();
        } catch {}
      }
    },
    cancel() {
      clearTimeout(timeoutId);
      controllerAbort.abort();
      reader.cancel().catch(() => {});
    },
  });

  return { body: stream };
}

function createLocalSseStream(reply: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const words = reply.split(/(\s+)/);
  const chunks: string[] = [];
  let acc = "";
  for (const token of words) {
    acc += token;
    if (acc.length >= 28) {
      chunks.push(acc);
      acc = "";
    }
  }
  if (acc) chunks.push(acc);

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      for (const delta of chunks) {
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ delta, provider: "local-heuristic", model: "motor-heuristico-cisco", done: false })}\n\n`
          )
        );
        await new Promise((r) => setTimeout(r, 12));
      }
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ delta: "", provider: "local-heuristic", model: "motor-heuristico-cisco", done: true })}\n\n`
        )
      );
      controller.close();
    },
  });
}

export async function POST(req: Request) {
  try {
    const parsed = await parseJsonBody<Record<string, any>>(req);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const rawMessage = body.message ?? body.prompt;
    if (typeof rawMessage !== "string" || !rawMessage.trim()) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }
    if (rawMessage.length > MAX_MESSAGE_CHARS) {
      return NextResponse.json(
        { error: `Message exceeds ${MAX_MESSAGE_CHARS} characters` },
        { status: 400 }
      );
    }
    const message = rawMessage.trim();
    const wantStream = body.stream === true;
    let sessionId: string | undefined;
    if (typeof body.sessionId === "string" && body.sessionId.trim()) {
      const trimmedSession = body.sessionId.trim();
      if (trimmedSession.length > MAX_SESSION_ID_CHARS || !isSafeSlug(trimmedSession)) {
        return NextResponse.json({ error: "Invalid sessionId" }, { status: 400 });
      }
      sessionId = trimmedSession;
    }

    const rawHistory = Array.isArray(body.conversationHistory) ? body.conversationHistory : [];
    const conversationHistory = rawHistory
      .slice(-MAX_HISTORY_ENTRIES)
      .filter((entry: any) => entry && typeof entry === "object" && typeof entry.text === "string")
      .map((entry: any) => ({
        sender: entry.sender === "user" ? "user" : "assistant",
        text: entry.text.slice(0, MAX_HISTORY_ENTRY_CHARS),
      }));
    const { labContext } = body;

    const config = readAiConfig();
    const ctxText = formatLabContext(labContext);
    const systemContent = `${SYSTEM_PROMPT}\n\nContexto del laboratorio activo:\n${ctxText}`;
    const apiKey = config.geminiApiKey || "";

    if (wantStream) {
      const sseHeaders = {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      };

      if (config.provider === "ollama" || config.provider === "auto") {
        try {
          const s = await streamOllamaToSse(
            config.ollamaBaseUrl,
            config.ollamaModel,
            systemContent,
            conversationHistory,
            message
          );
          if (s) return new Response(wrapSseAndPersist(s.body, sessionId, message), { headers: sseHeaders });
        } catch (err) {
          console.warn("Ollama stream failed:", err);
        }
      }

      if ((config.provider === "gemini" || config.provider === "auto") && apiKey) {
        try {
          const s = await streamGeminiToSse(
            apiKey,
            config.geminiModel,
            systemContent,
            conversationHistory,
            message
          );
          if (s) return new Response(wrapSseAndPersist(s.body, sessionId, message), { headers: sseHeaders });
        } catch (err) {
          console.warn("Gemini stream failed:", err);
        }
      }

      const fallbackReply = generateLocalResponse(
        message,
        typeof labContext === "string" ? labContext : labContext?.title
      );
      return new Response(wrapSseAndPersist(createLocalSseStream(fallbackReply), sessionId, message), { headers: sseHeaders });
    }

    // 1. Ollama explícito o primero en modo Auto
    if (config.provider === "ollama" || config.provider === "auto") {
      try {
        const ollamaOut = await callOllama(
          config.ollamaBaseUrl,
          config.ollamaModel,
          systemContent,
          conversationHistory,
          message
        );
        if (ollamaOut) {
          saveTurnToDb(sessionId, message, ollamaOut.reply, "ollama", ollamaOut.model);
          return NextResponse.json({
            reply: ollamaOut.reply,
            provider: "ollama",
            model: ollamaOut.model,
          });
        }
      } catch (ollamaErr) {
        console.warn("Ollama call failed:", ollamaErr);
      }
    }

    // 2. Gemini explícito o segundo en modo Auto
    if ((config.provider === "gemini" || config.provider === "auto") && apiKey) {
      try {
        const geminiOut = await callGemini(
          apiKey,
          config.geminiModel,
          systemContent,
          conversationHistory,
          message
        );
        if (geminiOut) {
          saveTurnToDb(sessionId, message, geminiOut.reply, "gemini", geminiOut.model);
          return NextResponse.json({
            reply: geminiOut.reply,
            provider: "gemini",
            model: geminiOut.model,
          });
        }
      } catch (geminiErr) {
        console.warn("Gemini API call failed:", geminiErr);
      }
    }

    // 3. Fallback a motor heurístico local de alta fidelidad
    const reply = generateLocalResponse(
      message,
      typeof labContext === "string" ? labContext : labContext?.title
    );
    saveTurnToDb(sessionId, message, reply, "local-heuristic", "motor-heuristico-cisco");
    return NextResponse.json({
      reply,
      provider: "local-heuristic",
      model: "motor-heuristico-cisco",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
