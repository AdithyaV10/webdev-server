import type { Express } from "express";
import { calculate } from "../validation";
export default function QueryParameters(app: Express) {
  app.get("/lab5/calculator", (req, res) => {
    res.send(calculate(req.query.a, req.query.b, req.query.operation).toString());
  });
}
