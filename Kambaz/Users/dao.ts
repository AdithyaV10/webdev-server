import { v4 as uuidv4 } from "uuid";
import type { User } from "../Database";
import model from "./model";
import enrollments from "../Enrollments/model";
import type { UserRecord } from "./schema";
export default function UsersDao() {
  const findAllUsers = () => model.find().lean();
  const findUserById = (id: string) => model.findById(id).lean();
  const findUserByUsername = (username: string) => model.findOne({ username }).lean();
  const findUserByCredentials = (username: string, password: string) => model.findOne({ username, password }).lean();
  const findUsersByRole = (role: string) => model.find({ role: role as UserRecord["role"] }).lean();
  const findUsersByPartialName = (name: string) => {
    const regex = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    return model.find({ $or: [{ firstName: regex }, { lastName: regex }] }).lean();
  };
  const createUser = async (user: Partial<User>) => (await new model({ ...user, _id: uuidv4() }).save()).toObject();
  const updateUser = (id: string, updates: Partial<User>) => {
    const { _id, ...fields } = updates; void _id;
    return model.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true }).lean();
  };
  const deleteUser = async (id: string) => {
    const user = await model.findByIdAndDelete(id);
    if (user) await enrollments.deleteMany({ user: id });
    return user;
  };
  return { findAllUsers, findUserById, findUserByUsername, findUserByCredentials, findUsersByRole, findUsersByPartialName, createUser, updateUser, deleteUser };
}
