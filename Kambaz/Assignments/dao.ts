import { v4 as uuidv4 } from "uuid";
import type { Assignment } from "../Database";
import model from "./model";

export type AssignmentEdits = Partial<Pick<Assignment, "title" | "description" | "points" | "due" | "available" | "until" | "fields">>;

export default function AssignmentsDao() {
  const findAssignmentsForCourse = (course: string) => model.find({ course });
  const createAssignment = (course: string, title: string, fields: AssignmentEdits) =>
    model.create({ ...fields, title, course, _id: uuidv4() });
  const updateAssignment = (id: string, fields: AssignmentEdits) =>
    model.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true });
  const deleteAssignment = (id: string) => model.findByIdAndDelete(id);
  return { findAssignmentsForCourse, createAssignment, updateAssignment, deleteAssignment };
}
