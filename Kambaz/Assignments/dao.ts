import { v4 as uuidv4 } from "uuid";
import type { Database } from "../Database";
type Item = Database["assignments"][number];
export default function AssignmentsDao(db: Database) {
  const findAssignmentsForCourse = (courseId: string) => db.assignments.filter(item => item.course === courseId);
  const createAssignment = (item: Item) => { const created = { ...item, _id: uuidv4() }; db.assignments.push(created); return created; };
  const updateAssignment = (id: string, updates: Partial<Item>) => {
    const item = db.assignments.find(item => item._id === id);
    if (item) Object.assign(item, updates, { _id: id, course: item.course });
    return item;
  };
  const deleteAssignment = (id: string) => { db.assignments = db.assignments.filter(item => item._id !== id); };
  return { findAssignmentsForCourse, createAssignment, updateAssignment, deleteAssignment };
}
