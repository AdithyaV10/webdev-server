import { v4 as uuidv4 } from "uuid";
import type { Database } from "../Database";
import model from "./model";
import EnrollmentsDao from "../Enrollments/dao";
type Course = Database["courses"][number];
export default function CoursesDao() {
  const findAllCourses = () => model.find();
  const findOwnedCourses = (ownerId: string) => model.find({ ownerId });
  const findCourseById = (id: string) => model.findById(id);
  const findCoursesForEnrolledUser = (userId: string) => EnrollmentsDao().findCoursesForUser(userId);
  const createCourse = (course: Partial<Course> & { ownerId: string }) => model.create({ ...course, _id: uuidv4() });
  const updateCourse = (id: string, updates: Partial<Course>) => {
    const { _id, ...fields } = updates; void _id;
    return model.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true });
  };
  const deleteCourse = (id: string) => model.findByIdAndDelete(id);
  return { findAllCourses, findOwnedCourses, findCourseById, findCoursesForEnrolledUser, createCourse, updateCourse, deleteCourse };
}
