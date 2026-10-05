import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, timingSafeEqual } from "crypto";
import { Request } from "express";
import { ListenTrackDto } from "../dto/listen-track.dto";

@Injectable()
export class ListenTrackGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const { eid, expires, hash } = req.query as any;

    if (expires < Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException("URL expired");
    }

    const contentSignedsecret = this.config.getOrThrow<string>(
      "CONTENT_SIGNED_SECRET",
    );

    const trackSignedSecret = this.config.getOrThrow<string>(
      "TRACK_SIGNED_SECRET",
    );

    const secret = contentSignedsecret + trackSignedSecret;

    const payload = `eid=${eid}&expires=${expires}`;

    const expectedHash = createHmac("sha256", secret)
      .update(payload)
      .digest("hex");

    if (hash !== expectedHash) {
      throw new UnauthorizedException("Invalid signature");
    }

    return true;
  }
}
