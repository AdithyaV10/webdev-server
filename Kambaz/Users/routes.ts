import type { Express } from "express";
import type { User } from "../Database";
import type { UserRecord } from "./schema";
import UsersDao from "./dao";
import { sessionCookieName, type sessionCookie } from "./session";
import { requireAdmin, requireUser } from "../access";
import { body, found, HttpError, text } from "../../validation";
export type PublicUser = Omit<User, "password">;
declare module "express-session" { interface SessionData { currentUser?: PublicUser; } }
export function publicUser(user: UserRecord): PublicUser {
  const { password, dob, lastActivity, ...safe } = user; void password;
  return { ...safe, dob: dob?.toISOString().slice(0, 10) ?? "", lastActivity: lastActivity?.toISOString().slice(0, 10) ?? "" };
}
export default function UserRoutes(app: Express, cookie: ReturnType<typeof sessionCookie>) {
  const dao = UsersDao();
  const userUpdates = (value: unknown) => {
    const input = body(value), updates: Partial<User> = {};
    for (const key of ["username", "password", "firstName", "lastName", "email", "role", "loginId", "section", "lastActivity", "totalActivity", "dob"] as const) {
      if (input[key] !== undefined) { if (typeof input[key] !== "string") throw new HttpError(400, `Invalid ${key}`); updates[key] = input[key]; }
    }
    if (updates.password === "") delete updates.password;
    return updates;
  };
  app.post("/api/users/signin", async (req, res) => {
    const input = body(req.body);
    const user = await dao.findUserByCredentials(text(input.username, "username"), text(input.password, "password"));
    if (!user) throw new HttpError(401, "Invalid username or password");
    req.session.regenerate(error => {
      if (error) { res.status(500).json({ message: "Unable to sign in" }); return; }
      req.session.currentUser = publicUser(user); res.json(publicUser(user));
    });
  });
  app.post("/api/users/signup", async (req, res) => {
    const updates = userUpdates(req.body);
    const username = text(updates.username, "username"), password = text(updates.password, "password");
    const role = updates.role ?? "STUDENT";
    if (role !== "STUDENT" && role !== "FACULTY") throw new HttpError(400, "Choose Faculty or Student");
    if (await dao.findUserByUsername(username)) throw new HttpError(400, "Username already in use");
    const user = await dao.createUser({ ...updates, username, password, role });
    req.session.regenerate(error => {
      if (error) { res.status(500).json({ message: "Unable to sign up" }); return; }
      req.session.currentUser = publicUser(user); res.json(publicUser(user));
    });
  });
  app.get("/api/users/profile", async (req, res) => {
    if (!req.session.currentUser) throw new HttpError(401, "Sign in required");
    const user = await dao.findUserById(req.session.currentUser._id);
    if (!user) throw new HttpError(401, "Sign in required");
    req.session.currentUser = publicUser(user); res.json(publicUser(user));
  });
  app.post("/api/users/signout", (req, res) => req.session.destroy(error => {
    if (error) { res.status(500).json({ message: "Unable to sign out" }); return; }
    res.clearCookie(sessionCookieName, cookie); res.sendStatus(200);
  }));
  app.get("/api/users", async (req, res) => {
    await requireAdmin(req);
    const { role, name } = req.query;
    if (role !== undefined && typeof role !== "string") throw new HttpError(400, "Invalid role");
    if (name !== undefined && typeof name !== "string") throw new HttpError(400, "Invalid name");
    const users = role ? await dao.findUsersByRole(role) : name ? await dao.findUsersByPartialName(name) : await dao.findAllUsers();
    res.json(users.map(publicUser));
  });
  app.get("/api/users/:userId", async (req, res) => {
    const user = await requireUser(req);
    if (user._id !== req.params.userId) await requireAdmin(req);
    res.json(publicUser(found(await dao.findUserById(String(req.params.userId)))));
  });
  app.post("/api/users", async (req, res) => {
    await requireAdmin(req);
    const updates = userUpdates(req.body); text(updates.username, "username"); text(updates.password, "password");
    if (updates.username && await dao.findUserByUsername(updates.username)) throw new HttpError(400, "Username already in use");
    res.json(publicUser(await dao.createUser(updates)));
  });
  app.put("/api/users/:userId", async (req, res) => {
    const id = String(req.params.userId), updates = userUpdates(req.body);
    const actor = await requireUser(req);
    if (actor._id !== id) await requireAdmin(req);
    const target = found(await dao.findUserById(id));
    if (actor.role !== "ADMIN" && updates.role !== undefined && updates.role !== target.role) throw new HttpError(403, "Role changes require an administrator");
    if (actor.role !== "ADMIN") delete updates.role;
    if (updates.username) {
      text(updates.username, "username");
      const existing = await dao.findUserByUsername(updates.username);
      if (existing && existing._id !== id) throw new HttpError(400, "Username already in use");
    }
    const user = publicUser(found(await dao.updateUser(id, updates)));
    if (req.session.currentUser?._id === id) req.session.currentUser = user;
    res.json(user);
  });
  app.delete("/api/users/:userId", async (req, res) => {
    await requireAdmin(req);
    const id = String(req.params.userId); found(await dao.findUserById(id)); await dao.deleteUser(id);
    if (req.session.currentUser?._id === id) delete req.session.currentUser;
    res.sendStatus(200);
  });
}
