import type { Express, RequestHandler } from "express";
import mongoose from "mongoose";
import { databaseReady } from "../Kambaz/Database/connection";
import TodoRoutes from "./Todos/routes";
export const requireDatabase: RequestHandler = (_req, res, next) => {
  if (!databaseReady()) { res.status(503).json({ message: "MongoDB is unavailable" }); return; }
  next();
};
export default function Lab6(app: Express) {
  app.get("/lab6/status", (_req, res) => {
    const mongo = mongoose.connection.readyState === 1;
    const configured = Boolean(process.env.DATABASE_CONNECTION_STRING);
    const note = !configured ? "DATABASE_CONNECTION_STRING is not set" : !mongo ? "MongoDB is disconnected" : !databaseReady() ? "Database initialization failed" : "Connected to MongoDB";
    res.json({ mongo, configured, ready: databaseReady(), note });
  });
  app.use("/lab6/todos", requireDatabase);
  TodoRoutes(app);
}
