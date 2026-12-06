import { randomUUID } from "node:crypto";
import { HttpError, found } from "../../validation";
import { grade, report, snapshotFor, takingQuestion } from "../Quizzes/grading";
import { responses } from "../Quizzes/validation";
import type { Attempt, Quiz, Response } from "../Quizzes/types";
import Attempts from "./model";

const scope = (quiz: Quiz, student: string) => ({ quiz: quiz._id, course: quiz.course, student });
export const limitFor = (quiz: Quiz) => quiz.settings.multipleAttempts ? quiz.settings.attemptLimit : 1;

export function availability(quiz: Quiz, now = new Date()) {
  const { available, until } = quiz.settings;
  if (until && now >= until) return "closed";
  if (available && now < available) return "future";
  return "available";
}

export function activeView(attempt: Attempt) {
  const { snapshot, status, startedAt, expiresAt, revision, _id, answers, number } = attempt;
  return {
    _id, number, status, startedAt, expiresAt, revision, answers,
    title: snapshot.title, description: snapshot.description,
    oneAtATime: snapshot.oneAtATime, lockAnswers: snapshot.lockAnswers,
    questions: snapshot.questions.map(takingQuestion),
  };
}

function review(attempt: Attempt) {
  const { snapshot } = attempt;
  const release = snapshot.release === "immediate" ||
    (snapshot.release === "scheduled" && !!snapshot.releaseAt && Date.now() >= snapshot.releaseAt.getTime());
  return {
    title: snapshot.title, number: attempt.number, submittedAt: attempt.submittedAt,
    ...report(snapshot.questions, attempt.answers, attempt, release),
  };
}

async function finalize(attempt: Attempt, now: Date, answers = attempt.answers) {
  const expired = now >= attempt.expiresAt;
  const submittedAt = expired ? attempt.expiresAt : now;
  const finalAnswers = expired ? attempt.answers : answers;
  return Attempts.findOneAndUpdate(
    { _id: attempt._id, revision: attempt.revision, status: "active" },
    { $set: { status: "submitted", submittedAt, answers: finalAnswers, ...grade(attempt.snapshot.questions, finalAnswers) }, $inc: { revision: 1 } },
    { returnDocument: "after" },
  ).lean();
}

async function settleExpired(attempt: Attempt) {
  let current = attempt;
  while (current.status === "active" && Date.now() >= current.expiresAt.getTime()) {
    current = await finalize(current, new Date()) ?? found(await Attempts.findById(current._id).lean());
  }
  return current;
}

export async function lastAttempt(quiz: Quiz, student: string) {
  const latest = await Attempts.findOne(scope(quiz, student)).sort({ number: -1 }).lean();
  if (!latest) return null;
  return settleExpired(latest);
}

export async function latestCompleted(quiz: Quiz, student: string) {
  const latest = await lastAttempt(quiz, student);
  if (!latest || latest.status === "submitted") return latest;
  return Attempts.findOne({ ...scope(quiz, student), status: "submitted" }).sort({ number: -1 }).lean();
}

export async function latestReview(quiz: Quiz, student: string) {
  return review(found(await latestCompleted(quiz, student), "No submitted attempt"));
}

export async function latestScores(quizzes: Quiz[], student: string) {
  const expired = await Attempts.find({ quiz: { $in: quizzes.map(quiz => quiz._id) }, student, status: "active", expiresAt: { $lte: new Date() } }).lean();
  await Promise.all(expired.map(settleExpired));
  const rows = await Attempts.aggregate<{ _id: string; earned: number; possible: number }>([
    { $match: { quiz: { $in: quizzes.map(quiz => quiz._id) }, student, status: "submitted" } },
    { $sort: { quiz: 1, number: -1 } },
    { $group: { _id: "$quiz", earned: { $first: "$earned" }, possible: { $first: "$possible" } } },
  ]);
  return new Map(rows.map(({ _id, earned, possible }) => [_id, { earned, possible }]));
}

export async function start(quiz: Quiz, student: string, expectedCompleted: number, code: string) {
  const previous = await lastAttempt(quiz, student);
  if (previous?.status === "active") return previous;
  const completed = previous?.number ?? 0;
  if (completed >= limitFor(quiz)) throw new HttpError(409, "Attempt limit reached");
  if (completed !== expectedCompleted) throw new HttpError(409, "Quiz attempt status changed. Refresh quiz details.");
  const now = new Date();
  if (availability(quiz, now) !== "available") throw new HttpError(409, "This quiz is not available");
  if (quiz.settings.accessCode && code !== quiz.settings.accessCode) throw new HttpError(403, "Incorrect access code");
  const expiresAt = new Date(Math.min(now.getTime() + quiz.settings.timeLimit * 60_000, quiz.settings.until?.getTime() ?? Infinity));
  try {
    const attempt = await Attempts.create({
      _id: randomUUID(), ...scope(quiz, student), number: completed + 1, status: "active",
      startedAt: now, expiresAt, snapshot: snapshotFor(quiz),
    });
    return attempt.toObject();
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    const existing = await Attempts.findOne({ ...scope(quiz, student), number: completed + 1 }).lean();
    if (existing?.status === "active") return existing;
    throw new HttpError(409, "Quiz attempt status changed. Refresh quiz details.");
  }
}

export async function saveAnswer(quiz: Quiz, student: string, id: string, raw: unknown, lock: boolean, revision: number) {
  const match = { _id: id, ...scope(quiz, student) };
  const attempt = await settleExpired(found(await Attempts.findOne(match).lean(), "Attempt not found"));
  if (attempt.status !== "active") throw new HttpError(409, "This attempt has been submitted");
  if (attempt.revision !== revision) throw new HttpError(409, "Responses changed. Reload the active attempt.");
  const [answer] = responses(attempt.snapshot.questions, [raw]);
  const existing = attempt.answers.find(item => item.questionId === answer.questionId);
  if (existing?.locked) throw new HttpError(409, "This answer is locked");
  const answers = attempt.answers.filter(item => item.questionId !== answer.questionId);
  answers.push({ ...answer, locked: lock && attempt.snapshot.lockAnswers });
  const updated = await Attempts.findOneAndUpdate(
    { ...match, status: "active", revision, expiresAt: { $gt: new Date() } },
    { $set: { answers }, $inc: { revision: 1 } }, { returnDocument: "after" },
  ).lean();
  if (!updated) throw new HttpError(409, "Responses changed or the attempt expired");
  return activeView(updated);
}

export async function submit(quiz: Quiz, student: string, id: string, raw: unknown, revision: number) {
  const match = { _id: id, ...scope(quiz, student) };
  let attempt: Attempt = found(await Attempts.findOne(match).lean(), "Attempt not found");
  if (attempt.status === "active" && new Date() < attempt.expiresAt) {
    if (attempt.revision !== revision) throw new HttpError(409, "Responses changed. Reload the active attempt.");
    const answers = new Map<string, Response>(attempt.answers.map(answer => [answer.questionId, answer]));
    for (const answer of responses(attempt.snapshot.questions, raw)) {
      const saved = answers.get(answer.questionId);
      if (!saved?.locked) answers.set(answer.questionId, answer);
      else if (saved.value !== answer.value) throw new HttpError(409, "This answer is locked");
    }
    attempt = await finalize(attempt, new Date(), [...answers.values()]) ?? found(await Attempts.findOne(match).lean());
  } else {
    attempt = await settleExpired(attempt);
  }
  if (attempt.status !== "submitted") throw new HttpError(409, "Responses changed. Reload the active attempt.");
  const latest = await latestCompleted(quiz, student);
  if (latest?._id !== attempt._id) throw new HttpError(404, "Attempt not found");
  return review(attempt);
}
