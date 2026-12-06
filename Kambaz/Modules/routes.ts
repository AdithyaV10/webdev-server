import type { Express } from "express";
import ModulesDao, { type ModuleEdits } from "./dao";
import Modules from "./model";
import { courseAccess } from "../access";
import { body, found, HttpError, text } from "../../validation";

function editableFields(value: unknown): ModuleEdits {
  const input = body(value);
  const fields: ModuleEdits = {};
  if (input.name !== undefined) fields.name = text(input.name, "name");
  for (const key of ["description"] as const) {
    const value = input[key];
    if (value === undefined) continue;
    if (typeof value !== "string") throw new HttpError(400, "Invalid " + key);
    fields[key] = value;
  }
  return fields;
}

export default function ModuleRoutes(app: Express) {
  const dao = ModulesDao();
  app.get("/api/courses/:courseId/modules", async (req, res) => {
    const course = String(req.params.courseId);
    await courseAccess(req, course);
    res.json(await dao.findModulesForCourse(course));
  });
  app.post("/api/courses/:courseId/modules", async (req, res) => {
    const course = String(req.params.courseId);
    await courseAccess(req, course, "owner");
    const fields = editableFields(req.body);
    res.json(await dao.createModule(course, text(fields.name, "name"), fields));
  });
  app.put("/api/modules/:moduleId", async (req, res) => {
    const item = found(await Modules.findById(String(req.params.moduleId)).lean());
    await courseAccess(req, item.course, "owner");
    res.json(found(await dao.updateModule(item._id, editableFields(req.body))));
  });
  app.delete("/api/modules/:moduleId", async (req, res) => {
    const id = String(req.params.moduleId);
    const item = found(await Modules.findById(id).lean());
    await courseAccess(req, item.course, "owner");
    found(await dao.deleteModule(id));
    res.sendStatus(200);
  });
}
