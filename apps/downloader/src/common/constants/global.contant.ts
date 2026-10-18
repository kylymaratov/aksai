import { config } from "dotenv";
config();

export const globalConfig = {
  APPNAME: process.env.APPNAME ?? "AKSAI",
};
