import type { Express } from "express";
import type { Database } from "../Database";
import CoursesDao from "./dao";
import EnrollmentsDao from "../Enrollments/dao";
import Modules from "../Modules/model";
import Assignments from "../Assignments/model";
import { publicUser } from "../Users/routes";
import Users from "../Users/model";
import { courseAccess, requireAdmin, requireUser } from "../access";
import { body, found, HttpError, text } from "../../validation";

function courseFields(value: unknown) {
  const input = body(value);
  const fields = Object.fromEntries(["name", "number", "description", "startDate", "endDate", "department", "credits", "image", "term"]
    .filter(key => input[key] !== undefined).map(key => [key, input[key]]));
  if (fields.name !== undefined) text(fields.name, "name");
  return fields as Partial<Database["courses"][number]>;
}

export default function CourseRoutes(app: Express) {
  const dao = CoursesDao(), enrollmentsDao = EnrollmentsDao();
  app.get("/api/courses", async (req, res) => {
    const user = await requireUser(req);
    res.json(user.role === "FACULTY" ? await dao.findOwnedCourses(user._id) : await dao.findAllCourses());
  });
  app.get("/api/courses/:courseId", async (req, res) => {
    const { course, owner } = await courseAccess(req, String(req.params.courseId));
    res.json({ ...course.toJSON(), canEdit: owner });
  });
  app.get("/api/courses/:courseId/users", async (req, res) => {
    const id = String(req.params.courseId);
    const { course, user, owner } = await courseAccess(req, id);
    const users = await enrollmentsDao.findUsersForCourse(id);
    if (course.ownerId && !users.some(person => person._id === course.ownerId)) {
      const instructor = await Users.findById(course.ownerId).lean();
      if (instructor) users.unshift(instructor);
    }
    res.json(users.map(person => {
      const safe = publicUser(person);
      if (owner || user.role === "ADMIN" || user._id === person._id) return safe;
      const { email, dob, ...roster } = safe;
      void email; void dob;
      return roster;
    }));
  });
  app.get("/api/users/:userId/courses", async (req, res) => {
    const user = await requireUser(req);
    const id = req.params.userId === "current" ? user._id : String(req.params.userId);
    if (id !== user._id) await requireAdmin(req);
    res.json(user.role === "FACULTY" ? await dao.findOwnedCourses(id) : await dao.findCoursesForEnrolledUser(id));
  });
  for (const path of ["/api/users/current/courses", "/api/courses"]) {
    app.post(path, async (req, res) => {
      const user = await requireUser(req);
      if (user.role !== "FACULTY") throw new HttpError(403, "Faculty access required");
      const fields = courseFields(req.body);
      text(fields.name, "name");
      res.json(await dao.createCourse({ ...fields, ownerId: user._id }));
    });
  }
  app.put("/api/courses/:courseId", async (req, res) => {
    const id = String(req.params.courseId);
    await courseAccess(req, id, "owner");
    res.json(found(await dao.updateCourse(id, courseFields(req.body))));
  });
  app.delete("/api/courses/:courseId", async (req, res) => {
    const id = String(req.params.courseId);
    await courseAccess(req, id, "owner");
    await dao.deleteCourse(id);
    await Promise.all([enrollmentsDao.unenrollAllUsersFromCourse(id), Modules.deleteMany({ course: id }), Assignments.deleteMany({ course: id })]);
    res.sendStatus(200);
  });
}
