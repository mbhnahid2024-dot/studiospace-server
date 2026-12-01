import type { Response } from "express";

interface SendResponseOptions<T> {
  statusCode?: number;
  success?: boolean;
  message: string;
  data?: T;
}

const sendResponse = <T>(
  res: Response,
  options: SendResponseOptions<T>,
): Response => {
  const { statusCode = 200, success = true, message, data } = options;

  return res.status(statusCode).json({
    success,
    message,
    ...(data !== undefined && { data }),
  });
};

export default sendResponse;
