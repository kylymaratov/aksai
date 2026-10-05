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
  getTrackData,
} from "@aksai/ytwrapper";
import { GetTrackInfoDto } from "./dto/track-info.dto";
import { GetTrackClipDto } from "./dto/track-clip.dto";
import { PrismaService, Track } from "@aksai/database";

@Injectable()
export class TrackService {
  private readonly logger = new Logger(TrackService.name);

  constructor(
    private readonly generate: GenerateService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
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

      const track = await this.getTrackInfo({ eid });

      const { filePath } = await saveAndGetTrackAudio(eid, track);

      return filePath;
    } catch (err) {
      throw new InternalServerErrorException(`Failed get track stream`);
    }
  }

  async getTrackClipPath(query: GetTrackClipDto): Promise<string> {
    try {
      const { eid } = query;

      const track = await this.getTrackInfo({ eid });

      const { filePath } = await saveAndGetTrackClip(eid, track);

      return filePath;
    } catch (err) {
      this.logger.error(err);
      throw new InternalServerErrorException(`Failed get clip stream`);
    }
  }

  async getTrackInfo(query: GetTrackInfoDto): Promise<Track> {
    const { eid } = query;

    const trackData = await this.prisma.track.findUnique({ where: { eid } });

    if (trackData) return trackData as Track;

    const newTrackData = await getTrackData(eid);

    await this.prisma.track.create({
      data: {
        ...newTrackData,

        tags: newTrackData.tags ?? undefined,
        categories: newTrackData.categories ?? undefined,
        track: newTrackData.track ?? undefined,
        album: newTrackData.album ?? undefined,
      },
    });
    return newTrackData;
  }
}
