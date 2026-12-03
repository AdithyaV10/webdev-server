import mongoose from "mongoose";
const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String, default: "" },
  course: { type: String, ref: "CourseModel", required: true, index: true },
  lessons: [{ _id: String, name: String, description: String, module: String }],
}, { collection: "modules", versionKey: false });
export default schema;
