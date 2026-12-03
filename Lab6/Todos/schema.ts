import mongoose from "mongoose";
const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  title: { type: String, required: true },
  completed: { type: Boolean, default: false },
}, { collection: "todos", versionKey: false });
export default schema;
