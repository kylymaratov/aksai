import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { GenerateTrackUrlDto } from "./dto/generate-url.dto";
import { type Request } from "express";
import { GenerateService } from "@/modules/generate/generate.service";
import { ConfigService } from "@nestjs/config";
import { GetTrackInfoDto } from "./dto/track-info.dto";
import { PrismaService } from "@aksai/database";

@Injectable()
export class TrackService {
  private readonly logger = new Logger(TrackService.name);

  constructor(
    private readonly generate: GenerateService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private async addTrackDownloadQueue(eid: string) {
    try {
      await Promise.all(
        (["AUDIO", "CLIP"] as const).map((type) =>
          this.prisma.downloadQueue.upsert({
            where: {
              trackEid_type: {
                trackEid: eid,
                type,
              },
            },
            create: {
              trackEid: eid,
              type,
              status: "PENDING",
            },
            update: {},
          }),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed add track to download queue ${error}`);
    }
  }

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

    this.addTrackDownloadQueue(eid);

    return {
      eid,
      signedUrl,
    };
  }

  async getTrackInfo(query: GetTrackInfoDto) {
    const { eid } = query;

    const trackQueue = await this.prisma.downloadQueue.findMany({
      where: { trackEid: eid },
    });

    const track = await this.prisma.track.findUnique({
      where: { eid },
      include: { source: true, audio: true, metadata: true, clip: true },
    });

    if (!track) throw new NotFoundException("Track not found in db");

    return {
      track,
      inQueue: trackQueue ?? null,
    };
  }
}
