export const quizTypes = ["Graded Quiz", "Practice Quiz", "Graded Survey", "Ungraded Survey"] as const;
export const assignmentGroups = ["Quizzes", "Exams", "Assignments", "Project"] as const;
export const releaseModes = ["immediate", "scheduled", "never"] as const;
export const questionTypes = ["multiple-choice", "true-false", "fill-in-the-blank"] as const;

export type QuizSettings = {
  type: typeof quizTypes[number];
  group: typeof assignmentGroups[number];
  shuffle: boolean;
  timeLimit: number;
  multipleAttempts: boolean;
  attemptLimit: number;
  release: typeof releaseModes[number];
  releaseAt: Date | null;
  accessCode: string;
  oneAtATime: boolean;
  webcam: boolean;
  lockAnswers: boolean;
  due: Date | null;
  available: Date | null;
  until: Date | null;
};

export type Choice = { id: string; text: string };
export type Answer = string | boolean;
export type Question = {
  id: string;
  type: typeof questionTypes[number];
  title: string;
  points: number;
  prompt: string;
  choices: Choice[];
  correctChoice?: string;
  correctBoolean?: boolean;
  accepted: string[];
};

export interface Quiz {
  _id: string;
  course: string;
  title: string;
  description: string;
  settings: QuizSettings;
  questions: Question[];
  published: boolean;
  deleted: boolean;
  revision: number;
}

export type Response = { questionId: string; value: Answer; locked?: boolean };
export type QuestionResult = { questionId: string; correct: boolean; points: number };

export interface Attempt {
  _id: string;
  course: string;
  quiz: string;
  student: string;
  number: number;
  status: "active" | "submitted";
  revision: number;
  startedAt: Date;
  expiresAt: Date;
  submittedAt?: Date;
  snapshot: {
    revision: number;
    title: string;
    description: string;
    questions: Question[];
    oneAtATime: boolean;
    lockAnswers: boolean;
    release: QuizSettings["release"];
    releaseAt: Date | null;
  };
  answers: Response[];
  results: QuestionResult[];
  earned: number;
  possible: number;
}
