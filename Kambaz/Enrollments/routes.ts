import type { Express, Request } from "express";
import CoursesDao from "../Courses/dao";
import UsersDao from "../Users/dao";
import EnrollmentsDao from "./dao";
import { found, HttpError } from "../../validation";
export default function EnrollmentRoutes(app: Express) {
  const dao = EnrollmentsDao();
  const ids = async (req: Request) => {
    const userId = req.params.userId === "current" ? req.session.currentUser?._id : String(req.params.userId);
    if (!userId) throw new HttpError(401, "Sign in required");
    const courseId = String(req.params.courseId);
    found(await UsersDao().findUserById(userId)); found(await CoursesDao().findCourseById(courseId));
    return { userId, courseId };
  };
  app.get("/api/enrollments", async (_req, res) => res.json(await dao.findAllEnrollments()));
  app.post("/api/users/:userId/courses/:courseId", async (req, res) => { const { userId, courseId } = await ids(req); res.json(await dao.enrollUserInCourse(userId, courseId)); });
  app.delete("/api/users/:userId/courses/:courseId", async (req, res) => { const { userId, courseId } = await ids(req); await dao.unenrollUserFromCourse(userId, courseId); res.sendStatus(200); });
}
