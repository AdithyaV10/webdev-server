import type { Express, Request } from "express";
import type { Database } from "../Database";
import EnrollmentsDao from "./dao";
import { found, HttpError } from "../../validation";
export default function EnrollmentRoutes(app: Express, db: Database) {
  const dao = EnrollmentsDao(db);
  const ids = (req: Request) => {
    const userId = req.params.userId === "current" ? req.session.currentUser?._id : String(req.params.userId);
    if (!userId) throw new HttpError(401, "Sign in required");
    const courseId = String(req.params.courseId);
    found(db.users.find(u => u._id === userId)); found(db.courses.find(c => c._id === courseId));
    return { userId, courseId };
  };
  app.get("/api/enrollments", (_req, res) => res.json(db.enrollments));
  app.post("/api/users/:userId/courses/:courseId", (req, res) => { const { userId, courseId } = ids(req); res.json(dao.enrollUserInCourse(userId, courseId)); });
  app.delete("/api/users/:userId/courses/:courseId", (req, res) => { const { userId, courseId } = ids(req); dao.unenrollUserFromCourse(userId, courseId); res.sendStatus(200); });
}
