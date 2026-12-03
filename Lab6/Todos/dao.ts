import { v4 as uuidv4 } from "uuid";
import model from "./model";
type Todo = { title: string; completed: boolean };
export default function TodosDao() {
  const findTodos = (completed?: boolean) => model.find(completed === undefined ? {} : { completed });
  const findTodoById = (id: string) => model.findById(id);
  const createTodo = (todo: Todo) => model.create({ ...todo, _id: uuidv4() });
  const updateTodo = (id: string, updates: Partial<Todo>) => model.findByIdAndUpdate(id, { $set: updates }, { returnDocument: "after", runValidators: true });
  const deleteTodo = (id: string) => model.findByIdAndDelete(id);
  return { findTodos, findTodoById, createTodo, updateTodo, deleteTodo };
}
