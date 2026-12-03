import type { Express } from "express";
import type { Database } from "../Database";
import AssignmentsDao from "./dao";
import CoursesDao from "../Courses/dao";
import { body, found, text } from "../../validation";
export default function AssignmentRoutes(app: Express) {
  const dao = AssignmentsDao(), courses = CoursesDao();
  app.get("/api/courses/:courseId/assignments", async (req, res) => {
    const courseId = String(req.params.courseId); found(await courses.findCourseById(courseId)); res.json(await dao.findAssignmentsForCourse(courseId));
  });
  app.post("/api/courses/:courseId/assignments", async (req, res) => {
    const courseId = String(req.params.courseId); found(await courses.findCourseById(courseId));
    const input = body(req.body); text(input.title, "title");
    const defaults = { description: "", points: 100, due: "", available: "", until: "", fields: {} };
    res.json(await dao.createAssignment({ ...defaults, ...input, course: courseId } as Database["assignments"][number]));
  });
  app.put("/api/assignments/:assignmentId", async (req, res) => {
    const input = body(req.body); if (input.title !== undefined) text(input.title, "title");
    delete input.editing;
    res.json(found(await dao.updateAssignment(String(req.params.assignmentId), input)));
  });
  app.delete("/api/assignments/:assignmentId", async (req, res) => {
    const id = String(req.params.assignmentId); found(await dao.deleteAssignment(id)); res.sendStatus(200);
  });
}
