import "dotenv/config";
import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import session from "express-session";
import Hello from "./Hello";
import Lab5 from "./Lab5";
import mongoose from "mongoose";
import Lab6, { requireDatabase } from "./Lab6";
import { connectDatabase } from "./Kambaz/Database/connection";
import UserRoutes from "./Kambaz/Users/routes";
import CourseRoutes from "./Kambaz/Courses/routes";
import ModuleRoutes from "./Kambaz/Modules/routes";
import AssignmentRoutes from "./Kambaz/Assignments/routes";
import EnrollmentRoutes from "./Kambaz/Enrollments/routes";
import { HttpError } from "./validation";
const app = express();
const production = process.env.SERVER_ENV === "production";
if (!process.env.SESSION_SECRET) throw new Error("SESSION_SECRET is required");
if (production && !process.env.CLIENT_URL) throw new Error("CLIENT_URL is required");
if (production) app.set("trust proxy", 1);
app.use(cors({ credentials: true, origin: process.env.CLIENT_URL || "http://localhost:3000" }));
app.use(session({
  secret: process.env.SESSION_SECRET, resave: false, saveUninitialized: false, proxy: production,
  cookie: { httpOnly: true, sameSite: production ? "none" : "lax", secure: production },
}));
app.use(express.json());
Hello(app); Lab5(app); Lab6(app);
app.use("/api", requireDatabase);
UserRoutes(app); CourseRoutes(app); ModuleRoutes(app); AssignmentRoutes(app); EnrollmentRoutes(app);
app.use((_req, res) => res.status(404).json({ message: "Route not found" }));
const errors: ErrorRequestHandler = (error, _req, res, _next) => {
  const duplicate = error?.code === 11000;
  const invalid = error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError;
  const status = error instanceof HttpError ? error.status : duplicate ? 409 : invalid || error instanceof SyntaxError ? 400 : 500;
  res.status(status).json({ message: duplicate ? "Username or enrollment already exists" : invalid ? "Invalid document data" : status === 500 ? "Server error" : error.message });
};
app.use(errors);
try { await connectDatabase(); }
catch { console.error("MongoDB connection or initialization failed. Check DATABASE_CONNECTION_STRING and the database service."); }
app.listen(process.env.PORT || 4000, () => console.log(`Server listening on port ${process.env.PORT || 4000}`));
