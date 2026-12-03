import type { Express, Request, Response } from "express";
import type { Database } from "../Database";
import CoursesDao from "./dao";
import EnrollmentsDao from "../Enrollments/dao";
import Modules from "../Modules/model";
import Assignments from "../Assignments/model";
import { publicUser } from "../Users/routes";
import { body, found, HttpError, text } from "../../validation";
export default function CourseRoutes(app: Express) {
  const dao = CoursesDao(), enrollmentsDao = EnrollmentsDao();
  app.get("/api/courses", async (_req, res) => res.json(await dao.findAllCourses()));
  app.get("/api/courses/:courseId", async (req, res) => res.json(found(await dao.findCourseById(String(req.params.courseId)))));
  app.get("/api/courses/:courseId/users", async (req, res) => {
    const id = String(req.params.courseId);
    found(await dao.findCourseById(id));
    const users = await enrollmentsDao.findUsersForCourse(id);
    res.json(users.map(user => publicUser(user.toObject())));
  });
  app.get("/api/users/:userId/courses", async (req, res) => {
    const id = req.params.userId === "current" ? req.session.currentUser?._id : String(req.params.userId);
    if (!id) throw new HttpError(401, "Sign in required");
    res.json(await dao.findCoursesForEnrolledUser(id));
  });
  const create = async (req: Request, res: Response) => {
    const input = body(req.body); text(input.name, "name");
    if (req.path === "/api/users/current/courses" && !req.session.currentUser) throw new HttpError(401, "Sign in required");
    const course = await dao.createCourse({ number: "", description: "", startDate: "", endDate: "", department: "", credits: 4, image: "/images/reactjs.jpg", term: "", ...input } as Database["courses"][number]);
    if (req.session.currentUser) await enrollmentsDao.enrollUserInCourse(req.session.currentUser._id, course._id);
    res.json(course);
  };
  app.post("/api/users/current/courses", create);
  app.post("/api/courses", create);
  app.put("/api/courses/:courseId", async (req, res) => {
    const input = body(req.body); if (input.name !== undefined) text(input.name, "name");
    res.json(found(await dao.updateCourse(String(req.params.courseId), input)));
  });
  app.delete("/api/courses/:courseId", async (req, res) => {
    const id = String(req.params.courseId);
    found(await dao.findCourseById(id));
    await enrollmentsDao.unenrollAllUsersFromCourse(id);
    await Modules.deleteMany({ course: id });
    await Assignments.deleteMany({ course: id });
    await dao.deleteCourse(id);
    res.sendStatus(200);
  });
}
