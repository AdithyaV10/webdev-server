import { v4 as uuidv4 } from "uuid";
import type { Database } from "../Database";
import model from "./model";
type Item = Database["modules"][number];
export default function ModulesDao() {
  const findModulesForCourse = (courseId: string) => model.find({ course: courseId });
  const createModule = (item: Partial<Item>) => model.create({ ...item, _id: uuidv4() });
  const updateModule = (id: string, updates: Partial<Item>) => {
    const { _id, course, ...fields } = updates; void _id; void course;
    return model.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true });
  };
  const deleteModule = (id: string) => model.findByIdAndDelete(id);
  return { findModulesForCourse, createModule, updateModule, deleteModule };
}
