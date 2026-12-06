import "dotenv/config";
import mongoose from "mongoose";
import db from "./index";
import { connectDatabase } from "./connection";
import Users from "../Users/model";
import Courses from "../Courses/model";
import Modules from "../Modules/model";
import Assignments from "../Assignments/model";
import Enrollments from "../Enrollments/model";
import { hashPassword, verifyPassword } from "../Users/password";
import { localDemoPassword, seedDemo } from "./demoSeed";

const fixtureOwners: Record<string, string> = { RS101: "678", RS102: "789", RS103: "678", RS104: "789" };
async function seedLocalFixtures() {
  const courseIds = new Set(db.courses.map(course => course._id));
  const userIds = new Set(db.users.map(user => user._id));
  if (new Set(db.users.map(user => user.username)).size !== db.users.length) throw new Error("Seed usernames must be unique");
  for (const item of [...db.modules, ...db.assignments, ...db.enrollments]) {
    if (!courseIds.has(item.course)) throw new Error("Invalid seed course relationship");
  }
  for (const item of db.enrollments) if (!userIds.has(item.user)) throw new Error("Invalid seed user relationship");
  for (const user of db.users) {
    const existing = await Users.findOne({ username: user.username });
    if (existing && existing._id !== user._id) throw new Error("A seed username belongs to a different existing user; no seed records were imported");
  }
  for (const enrollment of db.enrollments) {
    const existing = await Enrollments.findOne({ user: enrollment.user, course: enrollment.course });
    if (existing && existing._id !== enrollment._id) throw new Error("A seed enrollment pair already has a different ID; no seed records were imported");
  }
  const users = await Promise.all(db.users.map(async user => ({ ...user, password: await hashPassword(user.password) })));
  await Users.bulkWrite(users.map(user => ({ updateOne: { filter: { _id: user._id }, update: { $setOnInsert: user }, upsert: true } })));
  await Courses.bulkWrite(db.courses.map(course => ({ updateOne: { filter: { _id: course._id }, update: {  $setOnInsert: { ...course, ownerId: fixtureOwners[course._id] } }, upsert: true } })));
  await Modules.bulkWrite(db.modules.map(module => ({ updateOne: { filter: { _id: module._id }, update: { $setOnInsert: module }, upsert: true } })));
  await Assignments.bulkWrite(db.assignments.map(assignment => ({ updateOne: { filter: { _id: assignment._id }, update: { $setOnInsert: assignment }, upsert: true } })));
  await Enrollments.bulkWrite(db.enrollments.map(enrollment => ({ updateOne: { filter: { _id: enrollment._id }, update: { $setOnInsert: enrollment }, upsert: true } })));
}

async function seed() {
  const production = process.env.SERVER_ENV === "production" || process.env.NODE_ENV === "production";
  const configuredPassword = process.env.KAMBAZ_DEMO_PASSWORD;
  const knownPasswords = new Set([localDemoPassword, ...db.users.map(user => user.password)]);
  if (production && (!configuredPassword || configuredPassword.trim().length < 16 || knownPasswords.has(configuredPassword))) {
    throw new Error("Set KAMBAZ_DEMO_PASSWORD to a private password of at least 16 characters before production seeding");
  }
  if (!production && !/^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/[a-z_]+$/.test(process.env.DATABASE_CONNECTION_STRING ?? "")) {
    throw new Error("Local fixture seeding requires a loopback database URI");
  }
  await connectDatabase();
  if (production) {
    const legacy = await Users.exists({ _id: { $in: db.users.map(user => user._id) } });
    if (legacy) throw new Error("Legacy fixture accounts exist. Review the database before production seeding.");
    const existing = await Users.find({ _id: /^demo-/ }).select("+password").lean();
    for (const user of existing) {
      if (await verifyPassword(localDemoPassword, user.password)) {
        throw new Error("A demo account uses local credentials. Rotate it before production seeding.");
      }
    }
  } else {
    await seedLocalFixtures();
  }
  await seedDemo(production ? configuredPassword! : localDemoPassword);
  console.log(JSON.stringify({ users: await Users.countDocuments(), courses: await Courses.countDocuments(), modules: await Modules.countDocuments(), assignments: await Assignments.countDocuments(), enrollments: await Enrollments.countDocuments() }));
}
try { await seed(); }
catch (error) { console.error(error instanceof Error && /^(Set KAMBAZ_|Local fixture |Legacy fixture |A demo account |A seed |Invalid seed |Seed usernames)/.test(error.message) ? error.message : "Database seed failed"); process.exitCode = 1; }
finally { await mongoose.disconnect(); }
