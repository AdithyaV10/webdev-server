import mongoose from "mongoose";
import Users from "../Users/model";
import Courses from "../Courses/model";
import Modules from "../Modules/model";
import Assignments from "../Assignments/model";
import Enrollments from "../Enrollments/model";
mongoose.set("bufferCommands", false);
let ready = false;
export const databaseReady = () => ready && mongoose.connection.readyState === 1;
export async function connectDatabase() {
  const uri = process.env.DATABASE_CONNECTION_STRING || "mongodb://127.0.0.1:27017/kambaz";
  await mongoose.connect(uri, { dbName: "kambaz", serverSelectionTimeoutMS: 5000 });
  await Promise.all([Users.init(), Courses.init(), Modules.init(), Assignments.init(), Enrollments.init()]);
  ready = true;
}
