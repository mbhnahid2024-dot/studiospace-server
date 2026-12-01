import { env } from "../config/env.js";
import { AppError } from "./AppError.js";

interface ImgBBResponse {
  success: boolean;
  data?: {
    url: string;
    display_url: string;
    delete_url: string;
  };
  error?: {
    message: string;
  };
}

export const uploadImageToImgBB = async (
  file: Express.Multer.File,
): Promise<string> => {
  if (!env.IMGBB_API_KEY) {
    throw new AppError("Image upload service is not configured", 500);
  }

  const formData = new FormData();

  const imageBlob = new Blob([new Uint8Array(file.buffer)], {
    type: file.mimetype,
  });

  formData.append("image", imageBlob, file.originalname);

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${env.IMGBB_API_KEY}`,
    {
      method: "POST",
      body: formData,
    },
  );

  const result = (await response.json()) as ImgBBResponse;

  if (!response.ok || !result.success || !result.data?.url) {
    throw new AppError(result.error?.message || "Image upload failed", 502);
  }

  return result.data.url;
};
