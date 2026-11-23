import type { Express } from "express";
import { calculate } from "../validation";
export default function PathParameters(app: Express) {
  for (const operation of ["add", "subtract", "multiply", "divide"]) {
    app.get(`/lab5/${operation}/:a/:b`, (req, res) => {
      res.send(calculate(req.params.a, req.params.b, operation).toString());
    });
  }
}
