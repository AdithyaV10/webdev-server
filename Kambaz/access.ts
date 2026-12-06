import type { Request } from "express";
import { HttpError } from "../validation";
import Users from "./Users/model";
import Courses from "./Courses/model";
import Enrollments from "./Enrollments/model";

export async function requireUser(req: Request) {
  const id = req.session.currentUser?._id;
  const user = id && await Users.findById(id).lean();
  if (!user) throw new HttpError(401, "Sign in required");
  return user;
}

export async function requireAdmin(req: Request) {
  const user = await requireUser(req);
  if (user.role !== "ADMIN") throw new HttpError(403, "Administrator access required");
  return user;
}

export async function courseAccess(req: Request, courseId: string, permission: "read" | "owner" | "student" = "read") {
  const user = await requireUser(req);
  const course = await Courses.findById(courseId);
  if (!course) throw new HttpError(404, "Course not found");
  const owner = user.role === "FACULTY" && course.ownerId === user._id;
  if (owner && permission !== "student") return { course, user, owner };
  if (permission !== "owner" && user.role === "STUDENT" &&
      await Enrollments.exists({ course: courseId, user: user._id, status: "ENROLLED" })) {
    return { course, user, owner };
  }
  if (permission === "read" && user.role === "ADMIN") return { course, user, owner };
  throw new HttpError(403, "You do not have access to this course action");
}
