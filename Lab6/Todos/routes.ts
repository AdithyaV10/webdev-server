import type { Express } from "express";
import TodosDao from "./dao";
import { boolean, body, found, text } from "../../validation";
export default function TodoRoutes(app: Express) {
  const dao = TodosDao();
  const updates = (value: unknown) => {
    const input = body(value), result: { title?: string; completed?: boolean } = {};
    if (input.title !== undefined) result.title = text(input.title, "title");
    if (input.completed !== undefined) result.completed = boolean(input.completed);
    return result;
  };
  app.get("/lab6/todos", async (req, res) => res.json(await dao.findTodos(req.query.completed === undefined ? undefined : boolean(req.query.completed))));
  app.get("/lab6/todos/:id", async (req, res) => res.json(found(await dao.findTodoById(String(req.params.id)))));
  app.post("/lab6/todos", async (req, res) => {
    const input = updates(req.body);
    res.json(await dao.createTodo({ title: text(input.title, "title"), completed: input.completed ?? false }));
  });
  app.put("/lab6/todos/:id", async (req, res) => res.json(found(await dao.updateTodo(String(req.params.id), updates(req.body)))));
  app.delete("/lab6/todos/:id", async (req, res) => {
    found(await dao.deleteTodo(String(req.params.id)));
    res.sendStatus(200);
  });
}
