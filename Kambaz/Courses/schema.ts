import mongoose from "mongoose";
const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  ownerId: { type: String, ref: "UserModel", index: true },
  name: { type: String, required: true },
  number: { type: String, default: "" },
  description: { type: String, default: "" },
  startDate: Date,
  endDate: Date,
  department: { type: String, default: "" },
  credits: { type: Number, default: 4 },
  image: { type: String, default: "/images/reactjs.jpg" },
  term: { type: String, default: "" },
}, { collection: "courses", versionKey: false });
schema.set("toJSON", {
  transform: (_doc, value) => ({ ...value, startDate: value.startDate?.toISOString().slice(0, 10) ?? "", endDate: value.endDate?.toISOString().slice(0, 10) ?? "" }),
});
export default schema;
