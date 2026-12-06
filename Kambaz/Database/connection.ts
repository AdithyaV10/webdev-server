import mongoose from "mongoose";
import Users from "../Users/model";
import Courses from "../Courses/model";
import Modules from "../Modules/model";
import Assignments from "../Assignments/model";
import Enrollments from "../Enrollments/model";
import Quizzes from "../Quizzes/model";
import Attempts from "../QuizAttempts/model";

mongoose.set("bufferCommands", false);
let ready = false;
export const databaseReady = () => ready && mongoose.connection.readyState === 1;

export async function connectDatabase() {
  const uri = process.env.DATABASE_CONNECTION_STRING;
  const dbName = process.env.KAMBAZ_DATABASE;
  const test = dbName === "kambaz_final_test" && process.env.SERVER_ENV === "test"
    && uri && /^mongodb:\/\/127\.0\.0\.1:\d+\/kambaz_final_test(?:\?|$)/.test(uri);
  if (!uri || (dbName !== "kambaz_final" && !test)) {
    throw new Error("Configure an isolated final-project database");
  }
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 5000 });
  if (mongoose.connection.name !== dbName) {
    await mongoose.disconnect();
    throw new Error("Connected database did not match the final-project database");
  }
  await Promise.all([Users.init(), Courses.init(), Modules.init(), Assignments.init(), Enrollments.init(), Quizzes.init(), Attempts.init()]);
  ready = true;
}
