import mongoose from "mongoose";
const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  course: { type: String, ref: "CourseModel", required: true },
  user: { type: String, ref: "UserModel", required: true },
  grade: Number,
  letterGrade: String,
  enrollmentDate: Date,
  status: { type: String, enum: ["ENROLLED", "DROPPED", "COMPLETED"], default: "ENROLLED" },
}, { collection: "enrollments", versionKey: false });
schema.index({ user: 1, course: 1 }, { unique: true });
export default schema;
