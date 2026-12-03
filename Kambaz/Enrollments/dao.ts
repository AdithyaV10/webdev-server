import model from "./model";
import type { HydratedDocument, InferSchemaType } from "mongoose";
import courseSchema from "../Courses/schema";
import type { UserRecord } from "../Users/schema";
export default function EnrollmentsDao() {
  const findAllEnrollments = () => model.find();
  const findCoursesForUser = async (userId: string) => {
    const rows = await model.find({ user: userId }).populate<{ course: HydratedDocument<InferSchemaType<typeof courseSchema>> | null }>("course");
    return rows.map(row => row.course).filter(course => course !== null);
  };
  const findUsersForCourse = async (courseId: string) => {
    const rows = await model.find({ course: courseId }).populate<{ user: HydratedDocument<UserRecord> | null }>("user");
    return rows.map(row => row.user).filter(user => user !== null);
  };
  const enrollUserInCourse = (userId: string, courseId: string) => model.findOneAndUpdate(
    { user: userId, course: courseId },
    { $setOnInsert: { _id: `${userId}-${courseId}`, user: userId, course: courseId } },
    { upsert: true, returnDocument: "after", runValidators: true },
  );
  const unenrollUserFromCourse = (user: string, course: string) => model.deleteOne({ user, course });
  const unenrollAllUsersFromCourse = (course: string) => model.deleteMany({ course });
  return { findAllEnrollments, findCoursesForUser, findUsersForCourse, enrollUserInCourse, unenrollUserFromCourse, unenrollAllUsersFromCourse };
}
