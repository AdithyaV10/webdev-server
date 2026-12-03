import type { Express } from "express";
import type { Database } from "../Database";
import ModulesDao from "./dao";
import CoursesDao from "../Courses/dao";
import { body, found, text } from "../../validation";
export default function ModuleRoutes(app: Express) {
  const dao = ModulesDao(), courses = CoursesDao();
  app.get("/api/courses/:courseId/modules", async (req, res) => {
    const courseId = String(req.params.courseId); found(await courses.findCourseById(courseId)); res.json(await dao.findModulesForCourse(courseId));
  });
  app.post("/api/courses/:courseId/modules", async (req, res) => {
    const courseId = String(req.params.courseId); found(await courses.findCourseById(courseId));
    const input = body(req.body); text(input.name, "name");
    const defaults = { description: "", lessons: [] };
    res.json(await dao.createModule({ ...defaults, ...input, _id: "", name: text(input.name, "name"), course: courseId } as Database["modules"][number]));
  });
  app.put("/api/modules/:moduleId", async (req, res) => {
    const input = body(req.body); if (input.name !== undefined) text(input.name, "name");
    delete input.editing;
    res.json(found(await dao.updateModule(String(req.params.moduleId), input)));
  });
  app.delete("/api/modules/:moduleId", async (req, res) => {
    const id = String(req.params.moduleId); found(await dao.deleteModule(id)); res.sendStatus(200);
  });
}
