import { v4 as uuidv4 } from "uuid";
import type { Assignment } from "../Database";
import model from "./model";
export default function AssignmentsDao() {
  const findAssignmentsForCourse = (courseId: string) => model.find({ course: courseId });
  const createAssignment = (item: Partial<Assignment>) => model.create({ ...item, _id: uuidv4() });
  const updateAssignment = (id: string, updates: Partial<Assignment>) => {
    const { _id, course, ...fields } = updates; void _id; void course;
    return model.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true });
  };
  const deleteAssignment = (id: string) => model.findByIdAndDelete(id);
  return { findAssignmentsForCourse, createAssignment, updateAssignment, deleteAssignment };
}
