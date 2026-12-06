export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function text(value: unknown, name: string) {
  if (typeof value !== "string" || !value.trim()) throw new HttpError(400, `Invalid ${name}`);
  return value;
}
export function number(value: unknown, name: string) {
  if ((typeof value !== "string" && typeof value !== "number") || String(value).trim() === "" || !Number.isFinite(Number(value))) throw new HttpError(400, `Invalid ${name}`);
  return Number(value);
}
export function boolean(value: unknown) {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  throw new HttpError(400, "Invalid completed value");
}
export function body(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new HttpError(400, "Expected a JSON object");
  return value as Record<string, unknown>;
}
export function found<T>(value: T | null | undefined, message = "Resource not found"): NonNullable<T> {
  if (!value) throw new HttpError(404, message);
  return value as NonNullable<T>;
}
export function calculate(aValue: unknown, bValue: unknown, operation: unknown) {
  const a = number(aValue, "a"), b = number(bValue, "b");
  let result: number;
  switch (operation) {
    case "add": result = a + b; break;
    case "subtract": result = a - b; break;
    case "multiply": result = a * b; break;
    case "divide": if (b === 0) throw new HttpError(400, "Cannot divide by zero"); result = a / b; break;
    default: throw new HttpError(400, "Invalid operation");
  }
  if (!Number.isFinite(result)) throw new HttpError(400, "Invalid result");
  return result;
}
