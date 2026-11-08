import { Injectable } from "@nestjs/common";
import crypto from "crypto";

interface GenerateSignedUrlParam {
  secret: string;
  baseUrl: string;
  path: string;
}

@Injectable()
export class GenerateService {
  generateSignedUrl(eid: string, params: GenerateSignedUrlParam) {
    const expires = Math.floor(Date.now() / 1000) + 3600;

    const query = `eid=${eid}&expires=${expires}`;

    const hash = crypto
      .createHmac("sha256", params.secret)
      .update(query)
      .digest("hex");

    const baseUrl = `${params.baseUrl}/${params.path}?${query}`;
    const signedUrl = `${baseUrl}&token=${hash}`;

    return signedUrl;
  }
}
