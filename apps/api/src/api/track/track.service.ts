import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { ListenTrackDto } from "./dto/listen-track.dto";
import { GenerateTrackUrlDto } from "./dto/generate-url.dto";
import { type Request } from "express";
import { GenerateService } from "@/modules/generate/generate.service";
import { ConfigService } from "@nestjs/config";
import {
  downloadTrack,
  downloadTrackClip,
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

    await this.prisma.downloadQueue.upsert({
      where: {
        trackEid_type: {
          trackEid: eid,
          type: "AUDIO",
        },
      },
      create: {
        trackEid: eid,
        type: "AUDIO",
        status: "PENDING",
      },
      update: {},
    });

    await this.prisma.downloadQueue.upsert({
      where: {
        trackEid_type: {
          trackEid: eid,
          type: "CLIP",
        },
      },
      create: {
        trackEid: eid,
        type: "CLIP",
        status: "PENDING",
      },
      update: {},
    });

    return {
      eid,
      signedUrl,
    };
  }

  async getTrackInfo(query: GetTrackInfoDto) {
    const { eid } = query;

    const track = await this.prisma.track.findUnique({
      where: { eid },
      include: { source: true, audio: true, metadata: true, clip: true },
    });

    if (!track) throw new NotFoundException("Track not found");

    return track;
  }
}
