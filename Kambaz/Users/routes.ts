import type { Express } from "express";
import type { Database, User } from "../Database";
import UsersDao from "./dao";
import { body, found, HttpError, text } from "../../validation";
export type PublicUser = Omit<User, "password">;
declare module "express-session" { interface SessionData { currentUser?: PublicUser; } }
function publicUser(user: User): PublicUser {
  const { password, ...safe } = user; void password; return safe;
}
export default function UserRoutes(app: Express, db: Database) {
  const dao = UsersDao(db);
  const userUpdates = (value: unknown) => {
    const input = body(value), updates: Partial<User> = {};
    for (const key of ["username", "password", "firstName", "lastName", "email", "role", "loginId", "section", "lastActivity", "totalActivity", "dob"] as const) {
      if (input[key] !== undefined) { if (typeof input[key] !== "string") throw new HttpError(400, `Invalid ${key}`); updates[key] = input[key]; }
    }
    if (updates.password === "") delete updates.password;
    return updates;
  };
  app.post("/api/users/signin", (req, res) => {
    const input = body(req.body);
    const user = dao.findUserByCredentials(text(input.username, "username"), text(input.password, "password"));
    if (!user) throw new HttpError(401, "Invalid username or password");
    req.session.regenerate(error => {
      if (error) { res.status(500).json({ message: "Unable to sign in" }); return; }
      req.session.currentUser = publicUser(user); res.json(publicUser(user));
    });
  });
  app.post("/api/users/signup", (req, res) => {
    const updates = userUpdates(req.body);
    const username = text(updates.username, "username"), password = text(updates.password, "password");
    if (dao.findUserByUsername(username)) throw new HttpError(400, "Username already in use");
    const user = dao.createUser({ ...updates, username, password });
    req.session.regenerate(error => {
      if (error) { res.status(500).json({ message: "Unable to sign up" }); return; }
      req.session.currentUser = publicUser(user); res.json(publicUser(user));
    });
  });
  app.get("/api/users/profile", (req, res) => {
    if (!req.session.currentUser) throw new HttpError(401, "Sign in required");
    const user = dao.findUserById(req.session.currentUser._id);
    if (!user) throw new HttpError(401, "Sign in required");
    req.session.currentUser = publicUser(user); res.json(publicUser(user));
  });
  app.post("/api/users/signout", (req, res) => req.session.destroy(error => {
    if (error) { res.status(500).json({ message: "Unable to sign out" }); return; }
    res.clearCookie("connect.sid", { httpOnly: true, sameSite: process.env.SERVER_ENV === "production" ? "none" : "lax", secure: process.env.SERVER_ENV === "production" }); res.sendStatus(200);
  }));
  app.get("/api/users", (_req, res) => res.json(dao.findAllUsers().map(publicUser)));
  app.post("/api/users", (req, res) => {
    const updates = userUpdates(req.body); text(updates.firstName, "first name"); text(updates.lastName, "last name");
    if (updates.username && dao.findUserByUsername(updates.username)) throw new HttpError(400, "Username already in use");
    res.json(publicUser(dao.createUser(updates)));
  });
  app.put("/api/users/:userId", (req, res) => {
    const id = String(req.params.userId), updates = userUpdates(req.body);
    found(dao.findUserById(id));
    if (updates.username && db.users.some(u => u._id !== id && u.username === updates.username)) throw new HttpError(400, "Username already in use");
    const user = publicUser(found(dao.updateUser(id, updates)));
    if (req.session.currentUser?._id === id) req.session.currentUser = user;
    res.json(user);
  });
  app.delete("/api/users/:userId", (req, res) => {
    const id = String(req.params.userId); found(dao.findUserById(id)); dao.deleteUser(id);
    if (req.session.currentUser?._id === id) delete req.session.currentUser;
    res.sendStatus(200);
  });
}
