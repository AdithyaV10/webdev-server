import { randomUUID } from "node:crypto";
import type { Express, Request } from "express";
import { body, found, HttpError } from "../../validation";
import { courseAccess } from "../access";
import { activeView, availability, lastAttempt, latestCompleted, latestReview, latestScores, limitFor, saveAnswer, start, submit } from "../QuizAttempts/service";
import { grade, report, snapshotFor, takingQuestion, totalPoints } from "./grading";
import Quizzes from "./model";
import type { Quiz } from "./types";
import { flag, integer, questionList, quizSettings, responses, richText, string } from "./validation";

const path = "/api/courses/:courseId/quizzes";
const detail = path + "/:quizId";
const attempts = detail + "/attempts";

async function access(req: Request, permission: "read" | "owner" | "student" = "read") {
  const course = String(req.params.courseId);
  const actor = await courseAccess(req, course, permission);
  if (!actor.owner && actor.user.role !== "STUDENT") throw new HttpError(403, "Quiz access denied");
  return actor;
}

async function findQuiz(req: Request, permission: "read" | "owner" | "student" = "read") {
  const actor = await access(req, permission);
  const filter = { _id: String(req.params.quizId), course: actor.course._id, deleted: false, ...(actor.owner ? {} : { published: true }) };
  const quiz = found(await Quizzes.findOne(filter).lean(), "Quiz not found");
  return { quiz, actor, filter };
}

function summary(quiz: Quiz) {
  return {
    _id: quiz._id, course: quiz.course, title: quiz.title, published: quiz.published,
    availability: availability(quiz), due: quiz.settings.due, available: quiz.settings.available, until: quiz.settings.until,
    points: totalPoints(quiz.questions), questionCount: quiz.questions.length,
  };
}

function ownerView(quiz: Quiz) {
  return { ...summary(quiz), description: quiz.description, settings: quiz.settings, questions: quiz.questions, revision: quiz.revision };
}

export default function QuizRoutes(app: Express) {
  app.get(path, async (req, res) => {
    const { course, owner, user } = await access(req);
    const quizzes = await Quizzes.find({ course: course._id, deleted: false, ...(owner ? {} : { published: true }) }).lean();
    const scores = owner ? null : await latestScores(quizzes, user._id);
    res.json(quizzes.map(quiz => ({ ...summary(quiz), lastScore: scores?.get(quiz._id) })));
  });
  app.post(path, async (req, res) => {
    const { course } = await access(req, "owner");
    const quiz = await Quizzes.create({ _id: randomUUID(), course: course._id });
    res.status(201).json(ownerView(quiz.toObject()));
  });
  app.get(detail, async (req, res) => {
    const { quiz, actor } = await findQuiz(req);
    if (actor.owner) { res.json(ownerView(quiz)); return; }

    const latest = await lastAttempt(quiz, actor.user._id);
    const active = latest?.status === "active";
    const completed = active ? (latest?.number ?? 1) - 1 : latest?.number ?? 0;
    const previous = active ? await latestCompleted(quiz, actor.user._id) : latest;
    res.json({
      ...summary(quiz), description: quiz.description,
      student: {
        active, completed, attemptLimit: limitFor(quiz), needsCode: !!quiz.settings.accessCode,
        webcam: quiz.settings.webcam, timeLimit: quiz.settings.timeLimit,
        canStart: !!active || (availability(quiz) === "available" && completed < limitFor(quiz)),
        lastScore: previous ? { earned: previous.earned, possible: previous.possible } : null,
      },
    });
  });
  app.patch(detail, async (req, res) => {
    const { filter } = await findQuiz(req, "owner");
    const input = body(req.body);
    const revision = integer(input.revision, "quiz revision", 0);
    const changes: Partial<Quiz> = {};
    if (input.title !== undefined) changes.title = string(input.title, "quiz title", 200, true);
    if (input.description !== undefined) changes.description = richText(input.description);
    if (input.settings !== undefined) changes.settings = quizSettings(input.settings);
    if (input.questions !== undefined) changes.questions = questionList(input.questions);
    if (input.publish !== undefined && flag(input.publish, "publication")) changes.published = true;
    const updated = await Quizzes.findOneAndUpdate({ ...filter, revision }, { $set: changes, $inc: { revision: 1 } }, { returnDocument: "after", runValidators: true }).lean();
    if (!updated) throw new HttpError(409, "Quiz changed. Reload before saving.");
    res.json(ownerView(updated));
  });
  app.patch(detail + "/publication", async (req, res) => {
    const { filter } = await findQuiz(req, "owner");
    const published = flag(body(req.body).published, "publication");
    const quiz = found(await Quizzes.findOneAndUpdate(filter, { $set: { published }, $inc: { revision: 1 } }, { returnDocument: "after" }).lean(), "Quiz not found");
    res.json(summary(quiz));
  });
  app.delete(detail, async (req, res) => {
    const { filter } = await findQuiz(req, "owner");
    await Quizzes.updateOne(filter, { $set: { deleted: true, published: false } });
    res.sendStatus(204);
  });
  app.get(detail + "/preview", async (req, res) => {
    const { quiz } = await findQuiz(req, "owner");
    const snapshot = snapshotFor(quiz);
    res.json({
      title: snapshot.title, description: snapshot.description, revision: quiz.revision,
      questions: snapshot.questions.map(takingQuestion), oneAtATime: snapshot.oneAtATime,
      lockAnswers: snapshot.lockAnswers, expiresAt: new Date(Date.now() + quiz.settings.timeLimit * 60_000),
    });
  });
  app.post(detail + "/preview", async (req, res) => {
    const { quiz } = await findQuiz(req, "owner");
    const input = body(req.body);
    if (integer(input.revision, "quiz revision", 0) !== quiz.revision) throw new HttpError(409, "Quiz changed. Reload preview.");
    const answers = responses(quiz.questions, input.answers);
    res.json({ title: quiz.title, ...report(quiz.questions, answers, grade(quiz.questions, answers), true) });
  });
  app.post(attempts, async (req, res) => {
    const { quiz, actor } = await findQuiz(req, "student");
    const input = body(req.body);
    const attempt = await start(quiz, actor.user._id, integer(input.completed, "completed attempt count", 0), string(input.code ?? "", "access code"));
    res.json(activeView(attempt));
  });
  app.get(attempts + "/active", async (req, res) => {
    const { quiz, actor } = await findQuiz(req, "student");
    const attempt = found(await lastAttempt(quiz, actor.user._id), "No active attempt");
    res.json(attempt.status === "active" ? activeView(attempt) : { status: "submitted" });
  });
  app.get(attempts + "/latest", async (req, res) => {
    const { quiz, actor } = await findQuiz(req, "student");
    res.json(await latestReview(quiz, actor.user._id));
  });
  app.patch(attempts + "/:attemptId", async (req, res) => {
    const { quiz, actor } = await findQuiz(req, "student");
    const input = body(req.body);
    res.json(await saveAnswer(quiz, actor.user._id, String(req.params.attemptId), input.answer,
      flag(input.lock, "lock"), integer(input.revision, "attempt revision", 0)));
  });
  app.post(attempts + "/:attemptId/submit", async (req, res) => {
    const { quiz, actor } = await findQuiz(req, "student");
    const input = body(req.body);
    res.json(await submit(quiz, actor.user._id, String(req.params.attemptId), input.answers, integer(input.revision, "attempt revision", 0)));
  });
}
