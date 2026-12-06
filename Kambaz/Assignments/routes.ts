import type { Express } from "express";
import AssignmentsDao, { type AssignmentEdits } from "./dao";
import Assignments from "./model";
import { courseAccess } from "../access";
import { body, found, HttpError, number, text } from "../../validation";

function editableFields(value: unknown): AssignmentEdits {
  const input = body(value);
  const fields: AssignmentEdits = {};
  if (input.title !== undefined) fields.title = text(input.title, "title");
  for (const key of ["description", "due", "available", "until"] as const) {
    const value = input[key];
    if (value === undefined) continue;
    if (typeof value !== "string") throw new HttpError(400, "Invalid " + key);
    fields[key] = value;
  }
  if (input.points !== undefined) fields.points = number(input.points, "points");
  if (input.fields !== undefined) {
    fields.fields = Object.fromEntries(Object.entries(body(input.fields)).map(([key, value]) => {
      if (!/^wd-[a-z0-9-]+$/.test(key) || typeof value !== "string") throw new HttpError(400, "Invalid assignment form field");
      return [key, value];
    }));
  }
  return fields;
}

export default function AssignmentRoutes(app: Express) {
  const dao = AssignmentsDao();
  app.get("/api/courses/:courseId/assignments", async (req, res) => {
    const course = String(req.params.courseId);
    await courseAccess(req, course);
    res.json(await dao.findAssignmentsForCourse(course));
  });
  app.post("/api/courses/:courseId/assignments", async (req, res) => {
    const course = String(req.params.courseId);
    await courseAccess(req, course, "owner");
    const fields = editableFields(req.body);
    res.json(await dao.createAssignment(course, text(fields.title, "title"), fields));
  });
  app.put("/api/assignments/:assignmentId", async (req, res) => {
    const item = found(await Assignments.findById(String(req.params.assignmentId)).lean());
    await courseAccess(req, item.course, "owner");
    res.json(found(await dao.updateAssignment(item._id, editableFields(req.body))));
  });
  app.delete("/api/assignments/:assignmentId", async (req, res) => {
    const id = String(req.params.assignmentId);
    const item = found(await Assignments.findById(id).lean());
    await courseAccess(req, item.course, "owner");
    found(await dao.deleteAssignment(id));
    res.sendStatus(200);
  });
}
