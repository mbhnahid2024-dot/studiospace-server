import type { Request, Response } from "express";
import { AppError } from "../utils/AppError.js";
import catchAsync from "../utils/catchAsync.js";
import sendResponse from "../utils/sendResponse.js";
import { uploadImageToImgBB } from "../utils/uploadImage.js";

export const uploadStudioImages = catchAsync(
  async (req: Request, res: Response) => {
    const files = req.files as Express.Multer.File[] | undefined;

    if (!files || files.length === 0) {
      throw new AppError("Please select at least one image", 400);
    }

    const uploadedImages = await Promise.all(
      files.map(async (file) => {
        const imageUrl = await uploadImageToImgBB(file);

        return {
          url: imageUrl,
          originalName: file.originalname,
          size: file.size,
          mimeType: file.mimetype,
        };
      }),
    );

    return sendResponse(res, {
      statusCode: 201,
      message: "Studio images uploaded successfully",
      data: uploadedImages,
    });
  },
);
