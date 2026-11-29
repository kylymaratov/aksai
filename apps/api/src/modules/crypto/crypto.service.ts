import { Injectable } from "@nestjs/common";
import crypto, { createHmac, timingSafeEqual } from "crypto";

interface DoSignedUrlParam {
  eid: string;
  secret: string;
  baseUrl: string;
  path: string;
}

interface VerifySignedUrlParam {
  secret: string;
  url: string;
}

@Injectable()
export class CryptoService {
  doSignedUrl(params: DoSignedUrlParam) {
    const expires = Math.floor(Date.now() / 1000) + 3600;

    const query = `eid=${params.eid}&expires=${expires}`;

    const hash = crypto
      .createHmac("sha256", params.secret)
      .update(query)
      .digest("hex");

    const baseUrl = `${params.baseUrl}/${params.path}?${query}`;
    const signedUrl = `${baseUrl}&token=${hash}`;

    return signedUrl;
  }

  verifySignedUrl({ url, secret }: VerifySignedUrlParam) {
    const params = new URLSearchParams(url);

    const eid = params.get("eid");
    const expires = params.get("expires");
    const token = params.get("token");

    if (!eid || !expires || !token) return false;

    if (Math.floor(Date.now() / 1000) > Number(expires)) {
      return false;
    }

    const payload = `eid=${eid}&expires=${expires}`;

    const expected = createHmac("sha256", secret).update(payload).digest();

    const actual = Buffer.from(token, "hex");

    return (
      actual.length === expected.length && timingSafeEqual(actual, expected)
    );
  }
}
