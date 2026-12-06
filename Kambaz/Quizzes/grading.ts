import { randomInt } from "node:crypto";
import type { Attempt, Question, Quiz, Response } from "./types";

const total = (points: number[]) => Number(points.reduce((sum, point) => sum + point, 0).toFixed(8));
export const totalPoints = (questions: Question[]) => total(questions.map(question => question.points));

export function takingQuestion(question: Question) {
  const { id, type, title, points, prompt, choices } = question;
  return { id, type, title, points, prompt, choices };
}

export function snapshotFor(quiz: Quiz): Attempt["snapshot"] {
  return {
    revision: quiz.revision, title: quiz.title, description: quiz.description,
    oneAtATime: quiz.settings.oneAtATime, lockAnswers: quiz.settings.lockAnswers,
    release: quiz.settings.release, releaseAt: quiz.settings.releaseAt,
    questions: quiz.questions.map(question => {
      if (!quiz.settings.shuffle || question.type !== "multiple-choice") return question;
      const choices = [...question.choices];
      for (let i = choices.length - 1; i > 0; i--) {
        const pick = randomInt(i + 1);
        [choices[i], choices[pick]] = [choices[pick], choices[i]];
      }
      return { ...question, choices };
    }),
  };
}

export function grade(questions: Question[], answers: Response[]) {
  const submitted = new Map(answers.map(answer => [answer.questionId, answer.value]));
  const normalize = (input: string) => input.trim().toLowerCase();
  const results = questions.map(question => {
    const answer = submitted.get(question.id);
    let correct = false;
    if (answer !== undefined) {
      if (question.type === "multiple-choice") correct = answer === question.correctChoice;
      if (question.type === "true-false") correct = answer === question.correctBoolean;
      if (question.type === "fill-in-the-blank" && typeof answer === "string") {
        correct = question.accepted.some(expected => normalize(expected) === normalize(answer));
      }
    }
    return { questionId: question.id, correct, points: correct ? question.points : 0 };
  });
  return { results, earned: total(results.map(result => result.points)), possible: totalPoints(questions) };
}

export function report(questions: Question[], answers: Response[], grading: ReturnType<typeof grade>, release: boolean) {
  const perQuestion = new Map(grading.results.map(result => [result.questionId, result]));
  const submitted = new Map(answers.map(answer => [answer.questionId, answer.value]));
  return {
    earned: grading.earned, possible: grading.possible,
    questions: questions.map(question => ({
      ...takingQuestion(question),
      response: submitted.get(question.id),
      correct: perQuestion.get(question.id)?.correct ?? false,
      earned: perQuestion.get(question.id)?.points ?? 0,
      ...(release ? {
        correctChoice: question.correctChoice, correctBoolean: question.correctBoolean,
        accepted: question.type === "fill-in-the-blank" ? question.accepted : undefined,
      } : {}),
    })),
  };
}
