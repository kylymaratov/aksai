import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from "@nestjs/common";
import { ListenTrackDto } from "./dto/listen-track.dto";
import { GenerateTrackUrlDto } from "./dto/generate-url.dto";
import type { Request } from "express";
import { GenerateService } from "@/modules/generate/generate.service";
import { ConfigService } from "@nestjs/config";
import { saveAndGetTrackAudio } from "@aksai/ytwrapper";
import { ReadStream } from "fs";

@Injectable()
export class TrackService {
  constructor(
    private readonly generate: GenerateService,
    private readonly config: ConfigService,
  ) {}

  async generateUrl(req: Request, query: GenerateTrackUrlDto) {
    const { eid } = query;
    const host = `${req.protocol}://${req.host}`;
    const secret = this.config.get<string>("SIGNED_URL_SECRET", "default");

    const signedUrl = this.generate.generateSignedUrl(eid, host, secret);

    return {
      eid,
      signedUrl,
    };
  }

  async getTrackStream(query: ListenTrackDto): Promise<ReadStream> {
    const { eid } = query;

    const { stream } = await saveAndGetTrackAudio(eid);

    return stream;
  }
}
