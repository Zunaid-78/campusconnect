export class AppError extends Error {
  constructor(message: string, public readonly status: number = 400) {
    super(message);
    this.name = new.target.name;
  }
}
export class ValidationError extends AppError { constructor(m: string) { super(m, 400); } }
export class UnauthorizedError extends AppError { constructor(m = "Please sign in") { super(m, 401); } }
export class ForbiddenError extends AppError { constructor(m = "You are not allowed to do this") { super(m, 403); } }
export class NotFoundError extends AppError { constructor(m = "Not found") { super(m, 404); } }
export class ConflictError extends AppError { constructor(m: string) { super(m, 409); } }
