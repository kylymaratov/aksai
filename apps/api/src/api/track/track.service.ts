import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";
import { ListenTrackDto } from "./dto/listen-track.dto";
import { GenerateTrackUrlDto } from "./dto/generate-url.dto";
import type { Request } from "express";
import { GenerateService } from "@/modules/generate/generate.service";
import { ConfigService } from "@nestjs/config";
import { saveAndGetTrackAudio, saveAndGetTrackClip } from "@aksai/ytwrapper";
import { createReadStream, ReadStream } from "fs";

@Injectable()
export class TrackService {
  private readonly logger = new Logger(TrackService.name);

  constructor(
    private readonly generate: GenerateService,
    private readonly config: ConfigService,
  ) {}

  async generateUrl(req: Request, query: GenerateTrackUrlDto) {
    const { eid } = query;
    const host = `${req.protocol}://${req.host}`;
    const secret = this.config.get<string>("SIGNED_URL_SECRET", "default");

    const signedUrl = this.generate.generateSignedUrl(eid, host, secret);

    (saveAndGetTrackAudio(eid).catch((err) => {
      this.logger.error(err);
    }),
      saveAndGetTrackClip(eid).catch((err) => {
        this.logger.error(err);
      }));

    return {
      eid,
      signedUrl,
    };
  }

  async getTrackStream(query: ListenTrackDto): Promise<ReadStream> {
    try {
      const { eid } = query;

      const { filePath, track } = await saveAndGetTrackAudio(eid);

      console.log(track);

      return createReadStream(filePath);
    } catch (err) {
      throw new InternalServerErrorException(`Failed get track stream`);
    }
  }
}
