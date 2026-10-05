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
import {
  saveAndGetTrackAudio,
  saveAndGetTrackClip,
  getTrackInfo,
} from "@aksai/ytwrapper";
import { Track } from "@aksai/common";
import { GetTrackInfoDto } from "./dto/track-info.dto";
import { GetTrackClipDto } from "./dto/track-clip.dto";

@Injectable()
export class TrackService {
  private readonly logger = new Logger(TrackService.name);

  constructor(
    private readonly generate: GenerateService,
    private readonly config: ConfigService,
  ) {}

  async generateUrl(req: Request, query: GenerateTrackUrlDto) {
    const { eid, type } = query;
    const baseUrl = `${req.protocol}://${req.host}`;

    let secret = this.config.getOrThrow<string>("CONTENT_SIGNED_SECRET");
    let path = "api/track";

    if (type === "track") {
      secret += this.config.getOrThrow<string>("TRACK_SIGNED_SECRET");
      path += "/listen";
    }

    if (type === "clip") {
      secret += this.config.getOrThrow<string>("CLIP_SIGNED_SECRET");
      path += "/watch";
    }

    const signedUrl = this.generate.generateSignedUrl(eid, {
      baseUrl,
      secret,
      path,
    });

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

  async getTrackPath(query: ListenTrackDto): Promise<string> {
    try {
      const { eid } = query;

      const { filePath } = await saveAndGetTrackAudio(eid);

      return filePath;
    } catch (err) {
      throw new InternalServerErrorException(`Failed get track stream`);
    }
  }

  async getTrackInfo(query: GetTrackInfoDto): Promise<Track> {
    const { eid } = query;

    const trackInfo = await getTrackInfo(eid);
    return trackInfo;
  }

  async getTrackClipPath(query: GetTrackClipDto): Promise<string> {
    try {
      const { eid } = query;

      const { filePath } = await saveAndGetTrackClip(eid);

      return filePath;
    } catch (err) {
      throw new InternalServerErrorException(`Failed get clip stream`);
    }
  }
}
