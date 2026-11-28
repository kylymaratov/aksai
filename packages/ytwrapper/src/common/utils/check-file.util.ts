import { stat } from "fs/promises";

export const checkFile = async (filePath: string) => {
  try {
    const file = await stat(filePath);

    if (file.size < 0) return false;

    return true;
  } catch {
    return false;
  }
};
