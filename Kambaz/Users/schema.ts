import mongoose from "mongoose";
const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false },
  firstName: { type: String, default: "" },
  lastName: { type: String, default: "" },
  email: { type: String, default: "" },
  dob: Date,
  role: { type: String, enum: ["STUDENT", "TA", "FACULTY", "ADMIN", "USER"], default: "USER" },
  loginId: { type: String, default: "" },
  section: { type: String, default: "" },
  lastActivity: Date,
  totalActivity: { type: String, default: "" },
}, { collection: "users", versionKey: false });
export type UserRecord = mongoose.InferSchemaType<typeof schema>;
export default schema;
