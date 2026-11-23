import type { Express } from "express";
import { boolean, number, text } from "../validation";
export default function WorkingWithRemoteObjects(app: Express) {
  const assignment = { id: 1, title: "NodeJS Assignment", description: "Create a NodeJS server with ExpressJS", due: "2021-10-10", completed: false, score: 0 };
  const module = { id: "M1", name: "NodeJS", description: "Express HTTP server", course: "CS5610" };
  app.get("/lab5/assignment", (_req, res) => res.json(assignment));
  app.get("/lab5/assignment/title", (_req, res) => res.json(assignment.title));
  app.get("/lab5/assignment/title/:newTitle", (req, res) => { assignment.title = text(req.params.newTitle, "title"); res.json(assignment); });
  app.get("/lab5/assignment/score/:score", (req, res) => { assignment.score = number(req.params.score, "score"); res.json(assignment); });
  app.get("/lab5/assignment/completed/:completed", (req, res) => { assignment.completed = boolean(req.params.completed); res.json(assignment); });
  app.get("/lab5/module", (_req, res) => res.json(module));
  app.get("/lab5/module/name", (_req, res) => res.json(module.name));
  app.get("/lab5/module/name/:name", (req, res) => { module.name = text(req.params.name, "name"); res.json(module); });
  app.get("/lab5/module/description/:description", (req, res) => { module.description = text(req.params.description, "description"); res.json(module); });
}
