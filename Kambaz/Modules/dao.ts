import { v4 as uuidv4 } from "uuid";
import type { Database } from "../Database";
type Item = Database["modules"][number];
export default function ModulesDao(db: Database) {
  const findModulesForCourse = (courseId: string) => db.modules.filter(item => item.course === courseId);
  const createModule = (item: Item) => { const created = { ...item, _id: uuidv4() }; db.modules.push(created); return created; };
  const updateModule = (id: string, updates: Partial<Item>) => {
    const item = db.modules.find(item => item._id === id);
    if (item) Object.assign(item, updates, { _id: id, course: item.course });
    return item;
  };
  const deleteModule = (id: string) => { db.modules = db.modules.filter(item => item._id !== id); };
  return { findModulesForCourse, createModule, updateModule, deleteModule };
}
