import type { Express } from "express";
import type { Database } from "../Database";
import ModulesDao from "./dao";
import { body, found, text } from "../../validation";
export default function ModuleRoutes(app: Express, db: Database) {
  const dao = ModulesDao(db);
  app.get("/api/courses/:courseId/modules", (req, res) => {
    const courseId = String(req.params.courseId); found(db.courses.find(c => c._id === courseId)); res.json(dao.findModulesForCourse(courseId));
  });
  app.post("/api/courses/:courseId/modules", (req, res) => {
    const courseId = String(req.params.courseId); found(db.courses.find(c => c._id === courseId));
    const input = body(req.body); text(input.name, "name");
    const defaults = { description: "", lessons: [] };
    res.json(dao.createModule({ ...defaults, ...input, _id: "", name: text(input.name, "name"), course: courseId } as Database["modules"][number]));
  });
  app.put("/api/modules/:moduleId", (req, res) => {
    const input = body(req.body); if (input.name !== undefined) text(input.name, "name");
    delete input.editing;
    res.json(found(dao.updateModule(String(req.params.moduleId), input)));
  });
  app.delete("/api/modules/:moduleId", (req, res) => {
    const id = String(req.params.moduleId); found(db.modules.find(item => item._id === id)); dao.deleteModule(id); res.sendStatus(200);
  });
}
