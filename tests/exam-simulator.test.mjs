import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";

const ROOT = path.resolve(import.meta.dirname, "..");
const require = createRequire(import.meta.url);

const tsCache = new Map();
function loadTsModule(relPath, customMocks = {}) {
  const cacheKey = `${relPath}:${Object.keys(customMocks).join(",")}`;
  if (Object.keys(customMocks).length === 0 && tsCache.has(cacheKey)) {
    return tsCache.get(cacheKey);
  }
  const fullPath = path.join(ROOT, relPath);
  const src = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  if (Object.keys(customMocks).length === 0) {
    tsCache.set(cacheKey, mod.exports);
  }
  const customRequire = (specifier) => {
    if (customMocks[specifier]) return customMocks[specifier];
    if (specifier.startsWith("@/")) {
      const target = specifier.slice(2);
      const tsCandidate = target.endsWith(".ts") ? target : `${target}.ts`;
      const tsxCandidate = target.endsWith(".tsx") ? target : `${target}.tsx`;
      if (fs.existsSync(path.join(ROOT, tsCandidate))) {
        return loadTsModule(tsCandidate, customMocks);
      }
      if (fs.existsSync(path.join(ROOT, tsxCandidate))) {
        return loadTsModule(tsxCandidate, customMocks);
      }
    }
    return require(specifier);
  };
  const fn = vm.runInThisContext(
    `(function(exports, require, module, __filename, __dirname) {\n${outputText}\n})`,
    { filename: fullPath }
  );
  fn(mod.exports, customRequire, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

function loadExamSimulatorHelpers() {
  const dummyReact = {
    default: {},
    useState: (v) => [typeof v === "function" ? v() : v, () => {}],
    useEffect: () => {},
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
    useRef: (v) => ({ current: v }),
    createElement: () => null,
  };
  const iconProxy = new Proxy(
    {},
    {
      get: () => () => null,
    }
  );
  return loadTsModule("app/exam/ccna/ExamSimulatorClient.tsx", {
    react: dummyReact,
    "lucide-react": iconProxy,
    "@/components/ui": {
      Badge: () => null,
      Button: () => null,
      EmptyState: () => null,
      Modal: () => null,
      Panel: () => null,
      SelectInput: () => null,
    },
    "@/lib/toast": {
      notifyToast: () => {},
    },
  });
}

async function withIsolatedDb(fn) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ns-exam-db-"));
  const prevDbPath = process.env.DATABASE_PATH;
  const prevGlobalDb = globalThis.__networkstudio_db;
  const prevGlobalDbPath = globalThis.__networkstudio_db_path;
  process.env.DATABASE_PATH = path.join(tmpDir, "exam-test.db");
  delete globalThis.__networkstudio_db;
  delete globalThis.__networkstudio_db_path;

  try {
    return await fn(tmpDir);
  } finally {
    try {
      globalThis.__networkstudio_db?.close();
    } catch {}
    delete globalThis.__networkstudio_db;
    delete globalThis.__networkstudio_db_path;
    if (prevGlobalDb) globalThis.__networkstudio_db = prevGlobalDb;
    if (prevGlobalDbPath) globalThis.__networkstudio_db_path = prevGlobalDbPath;
    if (prevDbPath === undefined) delete process.env.DATABASE_PATH;
    else process.env.DATABASE_PATH = prevDbPath;
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    } catch {}
  }
}

test("content exam banks: CCNA (90P) + 5 tracks (60P c/u) con dominios e índices válidos", () => {
  const content = loadTsModule("lib/content.ts");
  const ccna = content.getCCNAExam();
  const tracks = content.getTrackExams();

  assert.ok(ccna && Array.isArray(ccna.questions));
  assert.equal(ccna.questions.length, 90);
  assert.equal(ccna.domains.length, 6);

  const expectedTracks = ["ccnp", "fortigate", "ccna-security", "linux-rhcsa", "kali-linux"];
  for (const slug of expectedTracks) {
    const bank = tracks[slug];
    assert.ok(bank, `Falta banco de examen para track ${slug}`);
    assert.equal(bank.questions.length, 60, `Track ${slug} debe tener 60 preguntas`);
    const validDomains = new Set(bank.domains.map((d) => d.id));
    for (const q of bank.questions) {
      assert.ok(validDomains.has(q.domain), `Dominio inválido ${q.domain} en ${slug}`);
      assert.ok(Array.isArray(q.options) && q.options.length >= 2);
      assert.ok(q.answer >= 0 && q.answer < q.options.length);
    }
  }
});

test("exam-simulator helpers: resolución de banco, modos, clamping y pool por dominio", () => {
  const sim = loadExamSimulatorHelpers();
  const content = loadTsModule("lib/content.ts");
  const ccna = content.getCCNAExam();
  const trackExams = content.getTrackExams();
  const allBanks = { ccna, ...trackExams };

  assert.equal(sim.resolveBankId(undefined, allBanks), "ccna");
  assert.equal(sim.resolveBankId("unknown-cert", allBanks), "ccna");
  assert.equal(sim.resolveBankId("fortigate", allBanks), "fortigate");
  assert.equal(sim.resolveBankId("linux-rhcsa", allBanks), "linux-rhcsa");

  // CCNA (90Q) incluye 15, 30, 60 y 90
  assert.deepEqual(sim.getAvailableModes(90), ["15", "30", "60", "90"]);
  assert.deepEqual(sim.getAvailableModes(60), ["15", "30", "60"]);
  assert.deepEqual(sim.getAvailableModes(40), ["15", "30", "40"]);
  assert.deepEqual(sim.getAvailableModes(30), ["15", "30"]);
  assert.deepEqual(sim.getAvailableModes(12), ["15"]);

  // Clamping al cambiar de un banco de 90P a uno de 60P o 15P
  assert.equal(sim.clampModeForBank("90", 60), "60");
  assert.equal(sim.clampModeForBank("30", 60), "30");
  assert.equal(sim.clampModeForBank("60", 20), "15");

  // Inicialización determinística para evitar mismatch SSR/CSR
  const init15 = sim.getDeterministicInitialQuestions(ccna.questions, 15);
  assert.equal(init15.length, 15);
  assert.deepEqual(
    init15.map((q) => q.id),
    ccna.questions.slice(0, 15).map((q) => q.id)
  );

  // Filtrado por dominio y selección ponderada
  const dom3Pool = sim.getDomainFilteredPool(ccna.questions, "3.0");
  assert.ok(dom3Pool.length > 0 && dom3Pool.every((q) => q.domain === "3.0"));
  assert.equal(sim.getDomainFilteredPool(ccna.questions, "ALL").length, 90);

  const selected30 = sim.selectQuestionsForMode(ccna.questions, 30, ccna.domains);
  assert.equal(selected30.length, 30);
  assert.equal(new Set(selected30.map((q) => q.id)).size, 30);
});

test("exam-simulator helpers: escalado proporcional del timer, cola de flashcards y cálculo de resultados sin indexOf", () => {
  const sim = loadExamSimulatorHelpers();

  // Timer estándar cuando selectedDomain === "ALL"
  assert.equal(sim.computeDurationSeconds("15", "ALL", 15), 25 * 60);
  assert.equal(sim.computeDurationSeconds("30", "ALL", 30), 45 * 60);
  assert.equal(sim.computeDurationSeconds("60", "ALL", 60), 90 * 60);
  assert.equal(sim.computeDurationSeconds("90", "ALL", 90), 120 * 60);

  // Timer escalado proporcionalmente en filtro por dominio
  assert.equal(sim.computeDurationSeconds("90", "1.0", 3), 5 * 60);
  assert.equal(sim.computeDurationSeconds("60", "3.0", 10), 15 * 60);
  assert.equal(sim.computeDurationSeconds("90", "3.0", 18), 27 * 60);

  // Cola de repaso en flashcards sin duplicar preguntas en activeQuestions
  let queue = [];
  queue = sim.enqueueFlashcardReview(queue, 2);
  queue = sim.enqueueFlashcardReview(queue, 5);
  queue = sim.enqueueFlashcardReview(queue, 2);
  assert.deepEqual(queue, [5, 2]);
  queue = sim.removeFromFlashQueue(queue, 5);
  assert.deepEqual(queue, [2]);

  // Cálculo de resultados por índice (soporta incluso objetos repetidos sin usar indexOf)
  const qShared = {
    id: 99,
    domain: "1.0",
    question: "Shared ref?",
    options: ["A", "B", "C", "D"],
    answer: 1,
    explanation: "B",
  };
  const qOther = {
    id: 100,
    domain: "2.0",
    question: "Other?",
    options: ["A", "B", "C", "D"],
    answer: 0,
    explanation: "A",
  };
  const mockExam = {
    passingScore: 825,
    maxScore: 1000,
    domains: [
      { id: "1.0", name: "Dom 1", weight: 50 },
      { id: "2.0", name: "Dom 2", weight: 50 },
    ],
  };
  const results = sim.computeExamResults(
    [qShared, qShared, qOther],
    { 0: 1, 1: 0, 2: 0 },
    mockExam
  );
  assert.equal(results.correctCount, 2);
  assert.equal(results.score, Math.round(300 + (2 / 3) * 700));
  assert.equal(results.passed, false);
  assert.equal(results.domainScores["1.0"], 50);
  assert.equal(results.domainScores["2.0"], 100);
  assert.equal(results.domainBreakdown[0].total, 2);
  assert.equal(results.domainBreakdown[0].correct, 1);

  // Filtrado exacto de intentos por banco (ccna vs ccna-security no colisionan)
  assert.equal(sim.attemptMatchesBank("ccna-practice-30q", "ccna"), true);
  assert.equal(sim.attemptMatchesBank("ccna-security-practice-60q", "ccna"), false);
  assert.equal(sim.attemptMatchesBank("ccna-security-practice-60q", "ccna-security"), true);
  assert.equal(sim.formatExamAttemptBadge("fortigate-practice-60q"), "FortiGate · 60P");
});

test("api/progress: validación de examen y límite ampliado de 20 recentExams ordenados DESC", async () => {
  await withIsolatedDb(async () => {
    const progressRoute = loadTsModule("app/api/progress/route.ts");

    // Validación de payload de examen
    const invalidSlugRes = await progressRoute.POST(
      new Request("http://localhost/api/progress", {
        method: "POST",
        body: JSON.stringify({
          type: "exam",
          payload: { examSlug: "../evil", score: 850, maxScore: 1000, passed: true },
        }),
      })
    );
    assert.equal(invalidSlugRes.status, 400);

    const overflowScoreRes = await progressRoute.POST(
      new Request("http://localhost/api/progress", {
        method: "POST",
        body: JSON.stringify({
          type: "exam",
          payload: { examSlug: "ccna-practice-15q", score: 1200, maxScore: 1000, passed: true },
        }),
      })
    );
    assert.equal(overflowScoreRes.status, 400);

    // Insertar 25 intentos multi-certificación
    const slugs = [
      "ccna-practice-15q",
      "ccnp-practice-30q",
      "fortigate-practice-60q",
      "ccna-security-practice-60q",
      "linux-rhcsa-practice-30q",
    ];
    for (let i = 1; i <= 25; i++) {
      const res = await progressRoute.POST(
        new Request("http://localhost/api/progress", {
          method: "POST",
          body: JSON.stringify({
            type: "exam",
            payload: {
              examSlug: slugs[i % slugs.length],
              score: 700 + i * 10,
              maxScore: 1000,
              passed: 700 + i * 10 >= 825,
              timeSeconds: 600 + i,
              domainScores: { "1.0": 80 },
            },
          }),
        })
      );
      assert.equal(res.status, 200);
    }

    const getRes = await progressRoute.GET();
    assert.equal(getRes.status, 200);
    const data = await getRes.json();
    assert.equal(data.recentExams.length, 20);
    assert.equal(data.recentExams[0].score, 950);
    assert.equal(data.recentExams[19].score, 760);
  });
});

test("exam routing & track CTA: /exam, /exam/ccna?bank= y /tracks/[trackSlug]", async () => {
  const content = loadTsModule("lib/content.ts");
  const mockClient = {
    ExamSimulatorClient: (props) => ({ type: "ExamSimulatorClient", props }),
  };

  const examRootPage = loadTsModule("app/exam/page.tsx", {
    react: require("react"),
    "@/lib/content": content,
    "./ccna/ExamSimulatorClient": mockClient,
  });
  const rootEl = await examRootPage.default({
    searchParams: Promise.resolve({ bank: "fortigate" }),
  });
  assert.equal(rootEl.type, mockClient.ExamSimulatorClient);
  assert.equal(rootEl.props.initialBank, "fortigate");
  assert.ok(rootEl.props.trackExams.fortigate);

  const rootDefaultEl = await examRootPage.default({});
  assert.equal(rootDefaultEl.props.initialBank, undefined);

  const ccnaExamPage = loadTsModule("app/exam/ccna/page.tsx", {
    react: require("react"),
    "@/lib/content": content,
    "./ExamSimulatorClient": mockClient,
  });
  const ccnaEl = await ccnaExamPage.default({
    searchParams: Promise.resolve({ bank: "ccnp" }),
  });
  assert.equal(ccnaEl.type, mockClient.ExamSimulatorClient);
  assert.equal(ccnaEl.props.initialBank, "ccnp");

  // Verificar que app/tracks/[trackSlug]/page.tsx incluye enlace /exam?bank=${track.slug}
  const trackPageSrc = fs.readFileSync(
    path.join(ROOT, "app/tracks/[trackSlug]/page.tsx"),
    "utf8"
  );
  assert.match(trackPageSrc, /getTrackExams/);
  assert.match(trackPageSrc, /\/exam\?bank=\$\{track\.slug\}/);
});
