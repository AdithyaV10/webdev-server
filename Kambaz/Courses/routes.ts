import type { Express, Request, Response } from "express";
import type { Database } from "../Database";
import CoursesDao from "./dao";
import EnrollmentsDao from "../Enrollments/dao";
import { body, found, HttpError, text } from "../../validation";
export default function CourseRoutes(app: Express, db: Database) {
  const dao = CoursesDao(db), enrollmentsDao = EnrollmentsDao(db);
  app.get("/api/courses", (_req, res) => res.json(dao.findAllCourses()));
  app.get("/api/users/:userId/courses", (req, res) => {
    const id = req.params.userId === "current" ? req.session.currentUser?._id : String(req.params.userId);
    if (!id) throw new HttpError(401, "Sign in required");
    res.json(dao.findCoursesForEnrolledUser(id));
  });
  const create = (req: Request, res: Response) => {
    const input = body(req.body); text(input.name, "name");
    if (req.path === "/api/users/current/courses" && !req.session.currentUser) throw new HttpError(401, "Sign in required");
    const course = dao.createCourse({ number: "", description: "", startDate: "", endDate: "", department: "", credits: 4, image: "/images/reactjs.jpg", term: "", ...input } as Database["courses"][number]);
    if (req.session.currentUser) enrollmentsDao.enrollUserInCourse(req.session.currentUser._id, course._id);
    res.json(course);
  };
  app.post("/api/users/current/courses", create);
  app.post("/api/courses", create);
  app.put("/api/courses/:courseId", (req, res) => {
    const input = body(req.body); if (input.name !== undefined) text(input.name, "name");
    res.json(found(dao.updateCourse(String(req.params.courseId), input)));
  });
  app.delete("/api/courses/:courseId", (req, res) => {
    const id = String(req.params.courseId); found(db.courses.find(c => c._id === id)); dao.deleteCourse(id); res.sendStatus(200);
  });
}
