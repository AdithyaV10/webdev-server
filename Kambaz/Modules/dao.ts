import { v4 as uuidv4 } from "uuid";
import type { Database } from "../Database";
import model from "./model";

export type ModuleEdits = Partial<Pick<Database["modules"][number], "name" | "description">>;

export default function ModulesDao() {
  const findModulesForCourse = (course: string) => model.find({ course });
  const createModule = (course: string, name: string, fields: ModuleEdits) =>
    model.create({ ...fields, name, course, _id: uuidv4() });
  const updateModule = (id: string, fields: ModuleEdits) =>
    model.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true });
  const deleteModule = (id: string) => model.findByIdAndDelete(id);
  return { findModulesForCourse, createModule, updateModule, deleteModule };
}
