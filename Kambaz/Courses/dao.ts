import { v4 as uuidv4 } from "uuid";
import type { Database } from "../Database";
type Course = Database["courses"][number];
export default function CoursesDao(db: Database) {
  const findAllCourses = () => db.courses;
  const findCoursesForEnrolledUser = (userId: string) => db.courses.filter(c => db.enrollments.some(e => e.user === userId && e.course === c._id));
  const createCourse = (course: Course) => { const created = { ...course, _id: uuidv4() }; db.courses.push(created); return created; };
  const updateCourse = (id: string, updates: Partial<Course>) => { const course = db.courses.find(c => c._id === id); if (course) Object.assign(course, updates, { _id: id }); return course; };
  const deleteCourse = (id: string) => {
    db.courses = db.courses.filter(c => c._id !== id); db.enrollments = db.enrollments.filter(e => e.course !== id);
    db.modules = db.modules.filter(m => m.course !== id); db.assignments = db.assignments.filter(a => a.course !== id);
  };
  return { findAllCourses, findCoursesForEnrolledUser, createCourse, updateCourse, deleteCourse };
}
