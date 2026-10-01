import { Injectable } from "@nestjs/common";
import crypto from "crypto";

@Injectable()
export class GenerateService {
  generateSignedUrl(eid: string, host: string, secret: string) {
    const expires = Math.floor(Date.now() / 1000) + 3600;

    const stringToVerify = `eid=${eid}&expires=${expires}`;

    const hash = crypto
      .createHmac("sha256", secret)
      .update(stringToVerify)
      .digest("hex");

    const baseUrl = `${host}/api/track/listen?eid=${eid}&expires=${expires}`;
    const signedUrl = `${baseUrl}&hash=${hash}`;

    return signedUrl;
  }
}
