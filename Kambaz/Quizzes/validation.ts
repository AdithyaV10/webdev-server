import sanitizeHtml from "sanitize-html";
import { body, HttpError, text } from "../../validation";
import {
  assignmentGroups, quizTypes, releaseModes, questionTypes,
  type Answer, type Question, type QuizSettings, type Response,
} from "./types";

export function string(value: unknown, label: string, max = 200, required = false) {
  if (typeof value !== "string" || value.length > max) throw new HttpError(400, "Invalid " + label);
  return required ? text(value, label).trim() : value;
}
export function integer(value: unknown, label: string, min: number, max = Number.MAX_SAFE_INTEGER) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new HttpError(400, "Invalid " + label);
  }
  return value;
}
export function flag(value: unknown, label: string) {
  if (typeof value !== "boolean") throw new HttpError(400, "Invalid " + label);
  return value;
}
function option<const T extends readonly string[]>(value: unknown, values: T, name: string): T[number] {
  if (typeof value !== "string" || !values.includes(value)) throw new HttpError(400, "Invalid " + name);
  return value;
}
function optionalDate(value: unknown, label: string) {
  if (value === null || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)) {
    throw new HttpError(400, "Invalid " + label);
  }
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.toISOString() !== value) throw new HttpError(400, "Invalid " + label);
  return date;
}
function items(value: unknown, label: string, min = 0): unknown[] {
  if (!Array.isArray(value) || value.length < min) throw new HttpError(400, "Invalid " + label);
  return value;
}
function points(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1_000_000) throw new HttpError(400, "Invalid question points");
  return value;
}
function id(value: unknown) {
  const result = string(value, "ID", 100, true);
  if (!/^[a-zA-Z0-9_-]+$/.test(result)) throw new HttpError(400, "Invalid ID");
  return result;
}
function unique(ids: string[]) {
  if (new Set(ids).size !== ids.length) throw new HttpError(400, "Duplicate IDs are not allowed");
}

export function richText(value: unknown, required = false) {
  const html = string(value, "formatted text", 32_000);
  const clean = sanitizeHtml(html, {
    allowedTags: ["p", "div", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "a"],
    allowedAttributes: { a: ["href"] },
    allowedSchemes: ["https", "http", "mailto"],
    allowProtocolRelative: false,
  });
  if (required && !sanitizeHtml(clean, { allowedTags: [], allowedAttributes: {} }).replace(/&nbsp;/g, "").trim()) {
    throw new HttpError(400, "Question text is required");
  }
  return clean;
}

export function quizSettings(value: unknown): QuizSettings {
  const input = body(value);
  const available = optionalDate(input.available, "available date");
  const until = optionalDate(input.until, "until date");
  if (available && until && available >= until) throw new HttpError(400, "Until must be after Available");
  const release = option(input.release, releaseModes, "correct answer release");
  const releaseAt = optionalDate(input.releaseAt, "correct answer release date");
  if (release === "scheduled" && !releaseAt) throw new HttpError(400, "Set a date for correct answer release");
  const multipleAttempts = flag(input.multipleAttempts, "multiple attempts");
  const oneAtATime = flag(input.oneAtATime, "one question at a time");
  return {
    type: option(input.type, quizTypes, "quiz type"), group: option(input.group, assignmentGroups, "assignment group"),
    shuffle: flag(input.shuffle, "shuffle"), timeLimit: integer(input.timeLimit, "time limit", 1, 100_000),
    multipleAttempts, attemptLimit: multipleAttempts ? integer(input.attemptLimit, "attempt limit", 1) : 1,
    release, releaseAt: release === "scheduled" ? releaseAt : null, accessCode: string(input.accessCode, "access code"),
    oneAtATime, webcam: flag(input.webcam, "webcam"), lockAnswers: oneAtATime && flag(input.lockAnswers, "lock answers"),
    due: optionalDate(input.due, "due date"), available, until,
  };
}

export function questionList(value: unknown) {
  const questions = items(value, "questions").map(raw => {
    const input = body(raw);
    const question: Question = {
      id: id(input.id), type: option(input.type, questionTypes, "question type"),
      title: string(input.title, "question title", 200, true), points: points(input.points),
      prompt: richText(input.prompt, true), choices: [], accepted: [],
    };
    if (question.type === "multiple-choice") {
      question.choices = items(input.choices, "choices", 2).map(rawChoice => {
        const choice = body(rawChoice);
        return { id: id(choice.id), text: string(choice.text, "choice", 4_000, true) };
      });
      unique(question.choices.map(choice => choice.id));
      question.correctChoice = id(input.correctChoice);
      if (!question.choices.some(choice => choice.id === question.correctChoice)) throw new HttpError(400, "Select one correct choice");
    } else if (question.type === "true-false") {
      question.correctBoolean = flag(input.correctBoolean, "correct answer");
    } else {
      question.accepted = items(input.accepted, "answers", 1).map(answer => string(answer, "acceptable answer", 4_000, true));
    }
    return question;
  });
  unique(questions.map(question => question.id));
  return questions;
}

export function answerValue(question: Question, value: unknown): Answer {
  if (question.type === "true-false") return flag(value, "answer");
  const answer = string(value, "answer", 4_000);
  if (question.type === "multiple-choice" && !question.choices.some(choice => choice.id === answer)) {
    throw new HttpError(400, "Invalid answer choice");
  }
  return answer;
}

export function responses(questions: Question[], value: unknown): Response[] {
  const byId = new Map(questions.map(question => [question.id, question]));
  const answers = items(value, "answers").map(raw => {
    const answer = body(raw);
    const question = byId.get(id(answer.questionId));
    if (!question) throw new HttpError(400, "Invalid question");
    return { questionId: question.id, value: answerValue(question, answer.value) };
  });
  unique(answers.map(answer => answer.questionId));
  return answers;
}
