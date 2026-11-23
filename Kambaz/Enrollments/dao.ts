import { v4 as uuidv4 } from "uuid";
import type { Database } from "../Database";
export default function EnrollmentsDao(db: Database) {
  const enrollUserInCourse = (userId: string, courseId: string) => {
    let enrollment = db.enrollments.find(e => e.user === userId && e.course === courseId);
    if (!enrollment) { enrollment = { _id: uuidv4(), user: userId, course: courseId }; db.enrollments.push(enrollment); }
    return enrollment;
  };
  const unenrollUserFromCourse = (userId: string, courseId: string) => { db.enrollments = db.enrollments.filter(e => e.user !== userId || e.course !== courseId); };
  return { enrollUserInCourse, unenrollUserFromCourse };
}
