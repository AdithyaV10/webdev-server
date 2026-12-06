import type { Express, Request } from "express";
import CoursesDao from "../Courses/dao";
import UsersDao from "../Users/dao";
import EnrollmentsDao from "./dao";
import { courseAccess, requireUser } from "../access";
import { found, HttpError } from "../../validation";

async function enrollmentIds(req: Request) {
  const actor = await requireUser(req);
  const userId = req.params.userId === "current" ? actor._id : String(req.params.userId);
  const courseId = String(req.params.courseId);
  if (actor.role === "STUDENT" && actor._id === userId) {
    found(await CoursesDao().findCourseById(courseId));
  } else {
    await courseAccess(req, courseId, "owner");
    const target = found(await UsersDao().findUserById(userId));
    if (target.role !== "STUDENT") throw new HttpError(403, "Only student enrollment can be changed");
  }
  return { userId, courseId };
}

export default function EnrollmentRoutes(app: Express) {
  const dao = EnrollmentsDao();
  app.get("/api/enrollments", async (req, res) => {
    const user = await requireUser(req);
    res.json(await dao.findEnrollmentsForUser(user._id));
  });
  app.post("/api/users/:userId/courses/:courseId", async (req, res) => {
    const { userId, courseId } = await enrollmentIds(req);
    res.json(await dao.enrollUserInCourse(userId, courseId));
  });
  app.delete("/api/users/:userId/courses/:courseId", async (req, res) => {
    const { userId, courseId } = await enrollmentIds(req);
    await dao.unenrollUserFromCourse(userId, courseId);
    res.sendStatus(200);
  });
}
