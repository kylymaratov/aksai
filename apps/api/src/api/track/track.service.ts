import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { GenerateService } from "@/modules/generate/generate.service";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "@aksai/database";
import { GetTrackDataDto } from "./dto/track-data.dto";
import { getTrackData } from "@aksai/ytwrapper";
import { RawTrack } from "@aksai/common";
import { GetSignedUrlDto } from "./dto/generate-url.dto";

@Injectable()
export class TrackService {
  private readonly logger = new Logger(TrackService.name);

  constructor(
    private readonly generate: GenerateService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private async addTrackDownloadQueue(eid: string): Promise<boolean> {
    try {
      const existingTrack = await this.prisma.track.findUnique({
        where: { eid: eid },
        include: { metadata: true },
      });

      if (!existingTrack) {
        const trackData: RawTrack = await getTrackData({ eid });

        if (!trackData) {
          this.logger.warn(
            `Track data not found or it's not a valid track for EID: ${eid}`,
          );
          return false;
        }

        await this.prisma.track.create({
          data: {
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
        });
      }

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

      return true;
    } catch (error) {
      this.logger.error(
        `Failed to add track audio or canvas to queue for EID ${eid}, error: ${error}`,
      );
      return false;
    }
  }

  async getSignedUrl(query: GetSignedUrlDto) {
    const { eid, type } = query;

    try {
      let queueItem = await this.prisma.downloadQueue.findUnique({
        where: {
          trackEid_type: {
            trackEid: eid,
            type,
          },
        },
      });

      if (!queueItem) {
        const added = await this.addTrackDownloadQueue(eid);

        if (!added) {
          throw new NotFoundException("Track not found or invalid track ID");
        }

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

      if (type === "AUDIO") {
        secret = this.config.getOrThrow<string>("TRACK_SIGNED_SECRET");
        path = "s3/track/listen";
      }

      if (type === "CANVAS") {
        secret = this.config.getOrThrow<string>("CANVAS_SIGNED_SECRET");
        path = "s3/canvas/play";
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
        include: { metadata: true },
      });

      if (!track) throw new NotFoundException("Track not found");

      return track;
    } catch (error) {
      this.logger.error(
        `Failed get & send track data trackEid: ${eid}, ${error}`,
      );
      throw error;
    }
  }
}
