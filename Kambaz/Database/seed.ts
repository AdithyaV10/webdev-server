import "dotenv/config";
import mongoose from "mongoose";
import db from "./index";
import { connectDatabase } from "./connection";
import Users from "../Users/model";
import Courses from "../Courses/model";
import Modules from "../Modules/model";
import Assignments from "../Assignments/model";
import Enrollments from "../Enrollments/model";
async function seed() {
  const courseIds = new Set(db.courses.map(course => course._id));
  const userIds = new Set(db.users.map(user => user._id));
  if (new Set(db.users.map(user => user.username)).size !== db.users.length) throw new Error("Seed usernames must be unique");
  for (const item of [...db.modules, ...db.assignments, ...db.enrollments]) {
    if (!courseIds.has(item.course)) throw new Error("Invalid seed course relationship");
  }
  for (const item of db.enrollments) if (!userIds.has(item.user)) throw new Error("Invalid seed user relationship");
  await connectDatabase();
  for (const user of db.users) {
    const existing = await Users.findOne({ username: user.username });
    if (existing && existing._id !== user._id) throw new Error("A seed username belongs to a different existing user; no seed records were imported");
  }
  for (const enrollment of db.enrollments) {
    const existing = await Enrollments.findOne({ user: enrollment.user, course: enrollment.course });
    if (existing && existing._id !== enrollment._id) throw new Error("A seed enrollment pair already has a different ID; no seed records were imported");
  }
  await Users.bulkWrite(db.users.map(user => ({ updateOne: { filter: { _id: user._id }, update: { $setOnInsert: user }, upsert: true } })));
  await Courses.bulkWrite(db.courses.map(course => ({ updateOne: { filter: { _id: course._id }, update: { $setOnInsert: course }, upsert: true } })));
  await Modules.bulkWrite(db.modules.map(module => ({ updateOne: { filter: { _id: module._id }, update: { $setOnInsert: module }, upsert: true } })));
  await Assignments.bulkWrite(db.assignments.map(assignment => ({ updateOne: { filter: { _id: assignment._id }, update: { $setOnInsert: assignment }, upsert: true } })));
  await Enrollments.bulkWrite(db.enrollments.map(enrollment => ({ updateOne: { filter: { _id: enrollment._id }, update: { $setOnInsert: enrollment }, upsert: true } })));
  console.log(JSON.stringify({ users: await Users.countDocuments(), courses: await Courses.countDocuments(), modules: await Modules.countDocuments(), assignments: await Assignments.countDocuments(), enrollments: await Enrollments.countDocuments() }));
}
try { await seed(); }
catch (error) { console.error(error instanceof mongoose.Error ? "Database seed failed; check connection, indexes, and document validation" : error instanceof Error && !error.message.includes("://") ? error.message : "Database seed failed"); process.exitCode = 1; }
finally { await mongoose.disconnect(); }
