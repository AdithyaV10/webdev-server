import mongoose from "mongoose";
import { questionSchema } from "../Quizzes/model";
import type { Attempt } from "../Quizzes/types";

const response = new mongoose.Schema({
  questionId: { type: String, required: true },
  value: { type: mongoose.Schema.Types.Mixed, required: true },
  locked: { type: Boolean, default: false },
}, { _id: false });
const result = new mongoose.Schema({
  questionId: String, correct: Boolean, points: Number,
}, { _id: false });
const snapshot = new mongoose.Schema({
  revision: Number, title: String, description: String, questions: [questionSchema],
  oneAtATime: Boolean, lockAnswers: Boolean, release: String, releaseAt: Date,
}, { _id: false });
const schema = new mongoose.Schema<Attempt>({
  _id: { type: String, required: true },
  course: { type: String, ref: "CourseModel", required: true },
  quiz: { type: String, ref: "QuizModel", required: true },
  student: { type: String, ref: "UserModel", required: true },
  number: { type: Number, required: true },
  status: { type: String, enum: ["active", "submitted"], required: true },
  revision: { type: Number, default: 0 },
  startedAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
  submittedAt: Date,
  snapshot: { type: snapshot, required: true },
  answers: [response],
  results: [result],
  earned: { type: Number, default: 0 },
  possible: { type: Number, default: 0 },
}, { collection: "quizAttempts", versionKey: false });

schema.index({ quiz: 1, student: 1, number: 1 }, { unique: true });
schema.index({ student: 1, quiz: 1 }, { unique: true, partialFilterExpression: { status: "active" } });
schema.index({ student: 1, course: 1, status: 1, quiz: 1, number: -1 });

export default mongoose.model<Attempt>("QuizAttemptModel", schema);
