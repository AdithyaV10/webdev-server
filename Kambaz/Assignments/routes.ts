import type { Express } from "express";
import type { Database } from "../Database";
import AssignmentsDao from "./dao";
import { body, found, text } from "../../validation";
export default function AssignmentRoutes(app: Express, db: Database) {
  const dao = AssignmentsDao(db);
  app.get("/api/courses/:courseId/assignments", (req, res) => {
    const courseId = String(req.params.courseId); found(db.courses.find(c => c._id === courseId)); res.json(dao.findAssignmentsForCourse(courseId));
  });
  app.post("/api/courses/:courseId/assignments", (req, res) => {
    const courseId = String(req.params.courseId); found(db.courses.find(c => c._id === courseId));
    const input = body(req.body); text(input.title, "title");
    const defaults = { description: "", points: 100, due: "", available: "", until: "", fields: {} };
    res.json(dao.createAssignment({ ...defaults, ...input, course: courseId } as Database["assignments"][number]));
  });
  app.put("/api/assignments/:assignmentId", (req, res) => {
    const input = body(req.body); if (input.title !== undefined) text(input.title, "title");
    delete input.editing;
    res.json(found(dao.updateAssignment(String(req.params.assignmentId), input)));
  });
  app.delete("/api/assignments/:assignmentId", (req, res) => {
    const id = String(req.params.assignmentId); found(db.assignments.find(item => item._id === id)); dao.deleteAssignment(id); res.sendStatus(200);
  });
}
