import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { GenerateTrackUrlDto } from "./dto/generate-url.dto";
import { GenerateService } from "@/modules/generate/generate.service";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "@aksai/database";
import { GetTrackDataDto } from "./dto/track-data.dto";
import { getTrackData } from "@aksai/ytwrapper";
import { RawTrack } from "@aksai/common";

@Injectable()
export class TrackService {
  private readonly logger = new Logger(TrackService.name);

  constructor(
    private readonly generate: GenerateService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private async notifyS3Service() {
    try {
      const rustServiceUrl = this.config.getOrThrow<string>("S3_HOST");

      await fetch(`${rustServiceUrl}/s3/notify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
    } catch (error) {
      this.logger.error(
        `Failed to notify S3 service about new queue tasks: ${error}`,
      );
    }
  }

  private async addTrackDownloadQueue(eid: string) {
    try {
      const trackData: RawTrack = await getTrackData({ eid });

      if (!trackData) {
        this.logger.warn(`Track data not found for EID: ${eid}`);
        return;
      }

      await this.prisma.track.upsert({
        where: { eid: eid },
        create: {
          eid: eid,
          metadata: {
            create: {
              title: trackData.title,
              artist: trackData.artist ?? null,
              thumbnail: trackData.thumbnail ?? null,
              rawTitle: trackData.rawTitle,
              sourceUrl: trackData.sourceUrl ?? "",
              album: trackData.album,
              categories: trackData.categories ?? [],
              description: trackData.description,
              genres: trackData.genres ?? [],
              releaseDate: trackData.releaseDate,
              tags: trackData.tags ?? [],
            },
          },
        },
        update: {
          metadata: {
            update: {
              title: trackData.title,
              artist: trackData.artist ?? null,
              thumbnail: trackData.thumbnail ?? null,
              rawTitle: trackData.rawTitle,
              sourceUrl: trackData.sourceUrl ?? "",
              album: trackData.album,
              categories: trackData.categories ?? [],
              description: trackData.description,
              genres: trackData.genres ?? [],
              releaseDate: trackData.releaseDate,
              tags: trackData.tags ?? [],
            },
          },
        },
      });

      const types = ["AUDIO", "CANVAS"] as const;
      await Promise.all(
        types.map((type) =>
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
              maxAttempts: 5,
            },
            update: {},
          }),
        ),
      );

      this.notifyS3Service();
    } catch (error) {
      this.logger.error(
        `Failed to add track audio or canvas to queue for EID ${eid}, error: ${error}`,
      );
    }
  }

  async generateUrl(query: GenerateTrackUrlDto) {
    const { eid, type } = query;
    const queueType = type.toUpperCase() as "AUDIO" | "CANVAS";

    try {
      let queueItem = await this.prisma.downloadQueue.findUnique({
        where: {
          trackEid_type: {
            trackEid: eid,
            type: queueType,
          },
        },
      });

      if (!queueItem) {
        this.addTrackDownloadQueue(eid);

        return {
          eid,
          status: "PROCESSING",
          message:
            "Track has been queued for download. Please try again later.",
          signedUrl: null,
        };
      }

      if (queueItem.status !== "COMPLETED") {
        return {
          eid,
          status: queueItem.status,
          message: `Media is currently ${queueItem.status.toLowerCase()}.`,
          signedUrl: null,
        };
      }

      const s3BaseUrl = this.config.getOrThrow<string>("S3_HOST");
      let secret = "";
      let path = "";

      if (type === "audio") {
        secret = this.config.getOrThrow<string>("TRACK_SIGNED_SECRET");
        path += "s3/track/listen";
      }

      if (type === "canvas") {
        secret = this.config.getOrThrow<string>("CANVAS_SIGNED_SECRET");
        path += "s3/canvas/play";
      }

      const signedUrl = this.generate.generateSignedUrl(eid, {
        baseUrl: s3BaseUrl,
        secret,
        path,
      });

      return {
        eid,
        status: "COMPLETED",
        signedUrl,
      };
    } catch (error) {
      this.logger.error(
        `Failed generate signed url for trackEid: ${eid}, ${error}`,
      );
      throw error;
    }
  }

  async getTrackInfo(query: GetTrackDataDto) {
    const { eid } = query;

    try {
      const track = await this.prisma.track.findUnique({
        where: { eid },
        include: { metadata: true, audio: true, canvas: true },
      });

      if (!track) throw new NotFoundException("Track not found");

      return track;
    } catch (error) {
      this.logger.error(
        `Failed get & send track data trackEid: ${eid}, ${error}`,
      );
    }
  }
}
