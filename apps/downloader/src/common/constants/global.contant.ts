import { config } from "dotenv";
config();

export const globalConfig = {
  APPNAME: process.env.APPNAME ?? "AKSAI",
};

export const MAX_ATTEMPTS = 5;
export const MAX_CONCURENCY = 10;
