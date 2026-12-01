import { ObjectId } from "mongodb";
import { AppError } from "./AppError.js";

export const toObjectId = (id: string, fieldName = "ID"): ObjectId => {
  if (!ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${fieldName}`, 400);
  }

  return new ObjectId(id);
};
