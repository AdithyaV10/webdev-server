import type { Express } from "express";
import { boolean, body, found, number, text } from "../validation";
type Todo = { id: number; title: string; completed: boolean; description?: string };
export default function WorkingWithRemoteArrays(app: Express) {
  let todos: Todo[] = [
    { id: 1, title: "Task 1", completed: false }, { id: 2, title: "Task 2", completed: true },
    { id: 3, title: "Task 3", completed: false }, { id: 4, title: "Task 4", completed: true },
  ];
  let nextId = Date.now();
  const find = (id: unknown, action = "find") => found(todos.find(t => t.id === number(id, "id")), `Unable to ${action} Todo with ID ${id}`);
  const updates = (value: unknown) => {
    const input = body(value);
    const result: Partial<Todo> = {};
    if (input.title !== undefined) result.title = text(input.title, "title");
    if (input.completed !== undefined) result.completed = boolean(input.completed);
    if (input.description !== undefined) { if (typeof input.description !== "string") text(undefined, "description"); result.description = input.description as string; }
    return result;
  };
  app.get("/lab5/todos", (req, res) => {
    res.json(req.query.completed === undefined ? todos : todos.filter(t => t.completed === boolean(req.query.completed)));
  });
  app.get("/lab5/todos/create", (_req, res) => { todos.push({ id: ++nextId, title: "New Task", completed: false }); res.json(todos); });
  app.get("/lab5/todos/:id", (req, res) => res.json(find(req.params.id)));
  app.get("/lab5/todos/:id/delete", (req, res) => { const todo = find(req.params.id, "delete"); todos = todos.filter(t => t.id !== todo.id); res.json(todos); });
  app.get("/lab5/todos/:id/title/:title", (req, res) => { find(req.params.id, "update").title = text(req.params.title, "title"); res.json(todos); });
  app.get("/lab5/todos/:id/completed/:completed", (req, res) => { find(req.params.id, "update").completed = boolean(req.params.completed); res.json(todos); });
  app.get("/lab5/todos/:id/description/:description", (req, res) => { find(req.params.id, "update").description = text(req.params.description, "description"); res.json(todos); });
  app.post("/lab5/todos", (req, res) => {
    const input = updates(req.body);
    const todo = { ...input, id: ++nextId, title: text(input.title, "title"), completed: input.completed ?? false };
    todos.push(todo); res.json(todo);
  });
  app.put("/lab5/todos/:id", (req, res) => { const todo = find(req.params.id, "update"); Object.assign(todo, updates(req.body)); res.sendStatus(200); });
  app.delete("/lab5/todos/:id", (req, res) => { const todo = find(req.params.id, "delete"); todos = todos.filter(t => t.id !== todo.id); res.sendStatus(200); });
}
