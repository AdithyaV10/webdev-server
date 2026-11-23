import { v4 as uuidv4 } from "uuid";
import type { Database, User } from "../Database";
export default function UsersDao(db: Database) {
  const findAllUsers = () => db.users;
  const findUserById = (id: string) => db.users.find(u => u._id === id);
  const findUserByUsername = (username: string) => db.users.find(u => u.username === username);
  const findUserByCredentials = (username: string, password: string) => db.users.find(u => u.username === username && u.password === password);
  const createUser = (user: Partial<User>) => {
    const created: User = { username: "", password: "", firstName: "", lastName: "", email: "", role: "STUDENT", loginId: "", section: "", lastActivity: "", totalActivity: "", ...user, _id: uuidv4() };
    db.users.push(created); return created;
  };
  const updateUser = (id: string, updates: Partial<User>) => {
    const user = findUserById(id);
    if (user) Object.assign(user, updates, { _id: id });
    return user;
  };
  const deleteUser = (id: string) => { db.users = db.users.filter(u => u._id !== id); db.enrollments = db.enrollments.filter(e => e.user !== id); };
  return { findAllUsers, findUserById, findUserByUsername, findUserByCredentials, createUser, updateUser, deleteUser };
}
