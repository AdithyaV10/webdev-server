import mongoose from "mongoose";
const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  course: { type: String, ref: "CourseModel", required: true, index: true },
  title: { type: String, required: true },
  description: { type: String, default: "" },
  points: { type: Number, default: 100, min: 0 },
  due: { type: String, default: "" },
  available: { type: String, default: "" },
  until: { type: String, default: "" },
  fields: { type: Map, of: String, default: {} },
}, { collection: "assignments", versionKey: false });
export default schema;
