import mongoose from "mongoose";
import { assignmentGroups, quizTypes, releaseModes, questionTypes, type Question, type Quiz, type QuizSettings } from "./types";

const choice = new mongoose.Schema({ id: String, text: String }, { _id: false });
export const questionSchema = new mongoose.Schema<Question>({
  id: { type: String, required: true },
  type: { type: String, enum: questionTypes, required: true },
  title: { type: String, required: true },
  points: { type: Number, min: 0, required: true },
  prompt: { type: String, required: true },
  choices: [choice],
  correctChoice: String,
  correctBoolean: Boolean,
  accepted: [String],
}, { _id: false });

const settings = new mongoose.Schema<QuizSettings>({
  type: { type: String, enum: quizTypes, default: "Graded Quiz" },
  group: { type: String, enum: assignmentGroups, default: "Quizzes" },
  shuffle: { type: Boolean, default: true },
  timeLimit: { type: Number, default: 20, min: 1 },
  multipleAttempts: { type: Boolean, default: false },
  attemptLimit: { type: Number, default: 1, min: 1 },
  release: { type: String, enum: releaseModes, default: "immediate" },
  releaseAt: { type: Date, default: null },
  accessCode: { type: String, default: "" },
  oneAtATime: { type: Boolean, default: true },
  webcam: { type: Boolean, default: false },
  lockAnswers: { type: Boolean, default: false },
  due: { type: Date, default: null },
  available: { type: Date, default: null },
  until: { type: Date, default: null },
}, { _id: false });

const schema = new mongoose.Schema<Quiz>({
  _id: { type: String, required: true },
  course: { type: String, ref: "CourseModel", required: true, index: true },
  title: { type: String, default: "Unnamed Quiz", required: true },
  description: { type: String, default: "" },
  settings: { type: settings, default: () => ({}) },
  questions: [questionSchema],
  published: { type: Boolean, default: false },
  deleted: { type: Boolean, default: false },
  revision: { type: Number, default: 0 },
}, { collection: "quizzes", versionKey: false });

export default mongoose.model<Quiz>("QuizModel", schema);
