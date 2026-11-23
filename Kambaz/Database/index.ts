import courses from "./courses.json";
import modules from "./modules.json";
import assignments from "./assignments.json";
import users from "./users.json";
import enrollments from "./enrollments.json";
export type User = (typeof users)[number] & { dob?: string };
export type Assignment = (typeof assignments)[number] & { until: string; fields: Record<string, string> };
const db = {
  courses, modules, users: users as User[], enrollments,
  assignments: assignments.map(a => ({ ...a, until: a.due, fields: {} })) as Assignment[],
};
export type Database = typeof db;
export default db;
