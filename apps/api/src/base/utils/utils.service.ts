import { DeviceType } from "@aksai/database";
import { Injectable } from "@nestjs/common";
import { UAParser } from "ua-parser-js";

@Injectable()
export class UtilsService {
  getDeviceTypeFromUserAgent(userAgent: string): DeviceType {
    const type = new UAParser(userAgent).getDevice().type;

    switch (type) {
      case "mobile":
        return "MOBILE";
      case "tablet":
        return "TABLET";
      case undefined:
        return "DESKTOP";
      default:
        return "OTHER";
    }
  }
}
