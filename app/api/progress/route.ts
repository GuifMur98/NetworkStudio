import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCCNAExam, getPlatformTotals, getTrackExams } from "@/lib/content";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const totals = getPlatformTotals();

    const totalLessons = totals.totalLessons;
    const totalLabs = totals.totalLabs;
    const totalManuals = totals.totalManuals;
    const totalItems = totalLessons + totalLabs;
    const ccnaExamCount = Array.isArray(getCCNAExam()?.questions) ? getCCNAExam().questions.length : 0;
    const trackExamCount = Object.values(getTrackExams() || {}).reduce(
      (acc: number, ex: any) => acc + (Array.isArray(ex?.questions) ? ex.questions.length : 0),
      0
    );
    const totalExamQuestions = ccnaExamCount + trackExamCount;

    // 1. Lecciones completadas
    const lessons = db.prepare("SELECT * FROM lesson_progress").all() as any[];
    const lessonsCompleted = lessons.filter((l) => l.completed === 1).length;

    // 2. Labs completados
    const labs = db.prepare("SELECT * FROM lab_progress").all() as any[];
    const labsCompleted = labs.filter((l) => l.completed === 1 || l.status === "completed").length;

    // 3. Intentos de examen
    const exams = db.prepare("SELECT * FROM exam_attempts ORDER BY created_at DESC LIMIT 5").all() as any[];

    // 4. Estadísticas de subneteo
    const row = (db.prepare("SELECT * FROM subnet_stats WHERE id = 1").get() as any) || {
      total_attempted: 0,
      correct_count: 0,
      current_streak: 0,
      best_streak: 0,
    };

    const subnetStats = {
      total_attempted: row.total_attempted || 0,
      correct_answers: row.correct_count || 0,
      incorrect_answers: Math.max(0, (row.total_attempted || 0) - (row.correct_count || 0)),
      current_streak: row.current_streak || 0,
      best_streak: row.best_streak || 0,
    };

    const completedItems = lessonsCompleted + labsCompleted;
    const overallPercentage = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

    return NextResponse.json({
      overall: {
        completedItems,
        totalItems,
        overallPercentage,
        lessonsCompleted,
        totalLessons,
        labsCompleted,
        totalLabs,
        totalManuals,
        totalExamQuestions,
      },
      lessons,
      labs,
      recentExams: exams,
      subnetStats,
    });
  } catch (err: any) {
    console.error("Progress fetch error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    let body: any;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    const { type, payload } = body ?? {};
    if (!payload || typeof payload !== "object") {
      return NextResponse.json({ error: "payload object is required" }, { status: 400 });
    }
    const db = getDb();

    if (type === "lesson") {
      const { lessonSlug, moduleSlug, completed, quizScore, quizTotal = 4 } = payload;
      if (typeof lessonSlug !== "string" || !lessonSlug || typeof moduleSlug !== "string" || !moduleSlug) {
        return NextResponse.json({ error: "lessonSlug and moduleSlug are required" }, { status: 400 });
      }
      db.prepare(`
        INSERT INTO lesson_progress (module_slug, lesson_slug, completed, quiz_score, quiz_total, updated_at)
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(module_slug, lesson_slug) DO UPDATE SET
          completed = MAX(lesson_progress.completed, excluded.completed),
          quiz_score = MAX(lesson_progress.quiz_score, excluded.quiz_score),
          quiz_total = excluded.quiz_total,
          updated_at = CURRENT_TIMESTAMP
      `).run(moduleSlug, lessonSlug, completed ? 1 : 0, quizScore || 0, quizTotal);

      return NextResponse.json({ success: true });
    }

    if (type === "lab_tasks") {
      const { labSlug, tasksChecked } = payload;
      if (typeof labSlug !== "string" || !labSlug) {
        return NextResponse.json({ error: "labSlug is required" }, { status: 400 });
      }
      db.prepare(`
        INSERT INTO lab_progress (lab_slug, status, tasks_checked, updated_at)
        VALUES (?, 'in_progress', ?, CURRENT_TIMESTAMP)
        ON CONFLICT(lab_slug) DO UPDATE SET
          status = CASE WHEN lab_progress.completed = 1 THEN 'completed' ELSE 'in_progress' END,
          tasks_checked = excluded.tasks_checked,
          updated_at = CURRENT_TIMESTAMP
      `).run(labSlug, JSON.stringify(tasksChecked || {}));

      return NextResponse.json({ success: true });
    }

    if (type === "subnet") {
      const { isCorrect } = payload;
      if (typeof isCorrect !== "boolean") {
        return NextResponse.json({ error: "isCorrect boolean is required" }, { status: 400 });
      }
      const stats = (db.prepare("SELECT * FROM subnet_stats WHERE id = 1").get() as any) || {
        total_attempted: 0,
        correct_count: 0,
        current_streak: 0,
        best_streak: 0,
      };

      const totalAttempted = (stats.total_attempted || 0) + 1;
      const correctCount = isCorrect ? (stats.correct_count || 0) + 1 : stats.correct_count || 0;
      const newStreak = isCorrect ? (stats.current_streak || 0) + 1 : 0;
      const bestStreak = Math.max(stats.best_streak || 0, newStreak);

      db.prepare(`
        UPDATE subnet_stats SET
          total_attempted = ?,
          correct_count = ?,
          current_streak = ?,
          best_streak = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
      `).run(totalAttempted, correctCount, newStreak, bestStreak);

      return NextResponse.json({
        success: true,
        stats: {
          total_attempted: totalAttempted,
          correct_answers: correctCount,
          incorrect_answers: Math.max(0, totalAttempted - correctCount),
          current_streak: newStreak,
          best_streak: bestStreak,
        },
      });
    }

    if (type === "exam") {
      const { examSlug = "ccna-practice", score, maxScore, passed, timeSeconds, domainScores } = payload;
      if (typeof score !== "number" || typeof maxScore !== "number") {
        return NextResponse.json({ error: "score and maxScore numbers are required" }, { status: 400 });
      }
      const percentage = maxScore > 0 ? Math.round((score / maxScore) * 1000) / 10 : 0;
      db.prepare(`
        INSERT INTO exam_attempts (exam_id, score, max_score, percentage, passed, time_spent_seconds, domain_scores)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        examSlug,
        score,
        maxScore,
        percentage,
        passed ? 1 : 0,
        timeSeconds || 0,
        JSON.stringify(domainScores || {})
      );

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  } catch (err: any) {
    console.error("Progress save error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
