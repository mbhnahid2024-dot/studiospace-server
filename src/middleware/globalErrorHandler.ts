import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.js";
import { env } from "../config/env.js";

const globalErrorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  let statusCode = 500;
  let message = "Internal Server Error";

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (error instanceof Error) {
    message = error.message;
  }

  const response: {
    success: false;
    message: string;
    stack?: string;
  } = {
    success: false,
    message:
      env.NODE_ENV === "production" && statusCode === 500
        ? "Something went wrong"
        : message,
  };

  if (env.NODE_ENV !== "production" && error instanceof Error) {
    response.stack = error.stack;
  }

  res.status(statusCode).json(response);
};

export default globalErrorHandler;
