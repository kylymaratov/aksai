import {
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { BullMqService, PrismaService } from "@aksai/database";
import { GetTrackDataDto } from "./dto/get-track-data.dto";
import { getTrackData, getTracksFromRelated } from "@aksai/ytwrapper";
import { RawTrack } from "@aksai/common";
import { GetSignedUrlDto } from "./dto/get-signed-url.dto";
import { GetRelatedTracksDto } from "./dto/get-related-tracks.dto";
import { GetRandomTracksDto } from "./dto/get-random-tracks.dto";
import { CryptoService } from "@/modules/crypto/crypto.service";
import { ListenTrackDto } from "./dto/listen-track.dto";

@Injectable()
export class TrackService {
  private readonly logger = new Logger(TrackService.name);

  private readonly MIN_SIMILIAR_TRACKS = 3;

  constructor(
    private readonly crypto: CryptoService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly bullmq: BullMqService,
  ) {}

  private async addTrackDownloadQueue(eid: string): Promise<boolean> {
    try {
      const track = await this.getTrackInfo({ eid }).catch(() => null);

      if (!track) {
        this.logger.warn(`Track data not found or invalid for EID: ${eid}`);
        return false;
      }

      const jobId = `track-${eid}`;

      const job = await this.bullmq.get(jobId);

      if (job) {
        const state = await this.bullmq.getState(jobId);

        if (state?.state === "completed") {
          return true;
        }

        if (state?.state === "failed") {
          await this.bullmq.retry(jobId);
          return true;
        }

        return true;
      }

      await this.bullmq.add(
        "download-track",
        { eid },
        {
          jobId,
          attempts: 5,
          backoff: {
            type: "exponential",
            delay: 1000,
          },
          removeOnComplete: 100,
          removeOnFail: 500,
        },
      );

      return true;
    } catch (error) {
      this.logger.error(
        `Failed to add task type to queue for EID ${eid}: ${error}`,
      );

      return false;
    }
  }

  async getSignedUrl(query: GetSignedUrlDto) {
    const { eid, type } = query;

    try {
      const jobId = `track-${eid}`;

      let job = await this.bullmq.get(jobId);

      if (!job) {
        const added = await this.addTrackDownloadQueue(eid);

        if (!added) {
          throw new NotFoundException(
            "Track not found or invalid YouTube track ID",
          );
        }

        return {
          eid,
          status: "pending",
          message: `Track has been queued. Please try again later.`,
          signedUrl: null,
        };
      }

      let state = await this.bullmq.getState(jobId);

      if (state?.state === "failed") {
        await this.bullmq.retry(jobId);

        return {
          eid,
          status: "PENDING",
          message: `Track has been queued again.`,
          signedUrl: null,
        };
      }

      if (state?.state !== "completed") {
        return {
          eid,
          status: state?.state.toUpperCase(),
          message: `Media is currently ${state?.state}.`,
          signedUrl: null,
        };
      }

      const secret = this.config.getOrThrow<string>("SIGNED_URL_SECRET") + eid;

      const path = type === "AUDIO" ? "api/track/listen" : "api/canvas/play";

      const signedUrl = this.crypto.doSignedUrl({
        eid,
        baseUrl: this.config.getOrThrow<string>("S3_HOST"),
        secret,
        path,
      });

      return {
        eid,
        status: "completed",
        signedUrl,
      };
    } catch (error) {
      this.logger.error(
        `Failed generate signed url for trackEid: ${eid}, error: ${error}`,
      );

      throw error;
    }
  }

  async getTrackInfo(query: GetTrackDataDto) {
    const { eid } = query;

    try {
      let track = await this.prisma.track.findUnique({
        where: { eid },
        include: {
          metadata: true,
          audio: true,
          canvas: true,
        },
      });

      if (!track) {
        const trackData: RawTrack = await getTrackData({ eid });

        if (!trackData) {
          throw new NotFoundException(
            "Track not found or invalid YouTube track ID",
          );
        }

        track = await this.prisma.track.create({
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
          include: {
            metadata: true,
            audio: true,
            canvas: true,
          },
        });
      }

      return track;
    } catch (error) {
      this.logger.error(
        `Failed get & send track data trackEid: ${eid}, error: ${error}`,
      );
      throw error;
    }
  }

  async getRelatedTracks(param: GetRelatedTracksDto) {
    const { trackEid, limit = 10 } = param;

    try {
      let track = await this.prisma.track.findUnique({
        where: { eid: trackEid },
        include: {
          relatedTo: {
            take: limit,
            orderBy: {
              position: "asc",
            },
            include: {
              targetTrack: {
                include: {
                  metadata: true,
                },
              },
            },
          },
        },
      });

      if (!track) {
        throw new NotFoundException("Track not found");
      }

      if (
        !track.relatedTo ||
        track.relatedTo.length < this.MIN_SIMILIAR_TRACKS
      ) {
        const parsedRelatedTracks = await getTracksFromRelated({
          eid: trackEid,
          limit,
        });

        if (parsedRelatedTracks && parsedRelatedTracks.length > 0) {
          for (let i = 0; i < parsedRelatedTracks.length; i++) {
            const relatedData = parsedRelatedTracks[i];
            const relatedEid = relatedData.eid;

            if (!relatedEid) continue;

            const targetTrackRecord = await this.prisma.track.upsert({
              where: { eid: relatedEid },
              create: {
                eid: relatedEid,
                metadata: {
                  create: {
                    title: relatedData.title,
                    artist: relatedData.artist ?? null,
                    thumbnail: relatedData.thumbnail ?? null,
                    rawTitle: relatedData.rawTitle ?? relatedData.title,
                    sourceUrl: relatedData.sourceUrl ?? "",
                    album: relatedData.album,
                    categories: relatedData.categories ?? [],
                    description: relatedData.description,
                    genres: relatedData.genres ?? [],
                    releaseDate: relatedData.releaseDate,
                    tags: relatedData.tags ?? [],
                  },
                },
              },
              update: {},
            });

            await this.prisma.trackRelation.upsert({
              where: {
                sourceTrackId_targetTrackId: {
                  sourceTrackId: track.id,
                  targetTrackId: targetTrackRecord.id,
                },
              },
              create: {
                sourceTrackId: track.id,
                targetTrackId: targetTrackRecord.id,
                position: i,
              },
              update: {
                position: i,
              },
            });
          }

          track = await this.prisma.track.findUnique({
            where: { eid: trackEid },
            include: {
              relatedTo: {
                take: limit,
                orderBy: {
                  position: "asc",
                },
                include: {
                  targetTrack: {
                    include: {
                      metadata: true,
                    },
                  },
                },
              },
            },
          });
        }
      }

      return track?.relatedTo.map((relation) => relation.targetTrack) ?? [];
    } catch (error) {
      this.logger.error(
        `Failed to get related tracks for EID: ${trackEid}, error: ${error}`,
      );
      throw error;
    }
  }

  async getRandomTracks(query: GetRandomTracksDto) {
    const { limit = 10 } = query;

    try {
      const tracks = await this.prisma.$queryRaw`
      SELECT 
        t.id, 
        t.eid,
        json_build_object(
          'title', m.title,
          'artist', m.artist,
          'thumbnail', m.thumbnail
        ) as metadata
      FROM "Track" t
      LEFT JOIN "TrackMetadata" m ON m."trackId" = t.id
      ORDER BY RANDOM() 
      LIMIT ${limit};
    `;

      return tracks;
    } catch (error) {
      this.logger.error("Failed to fetch random tracks", error);
      throw error;
    }
  }

  async verifyUrlToListen(query: ListenTrackDto) {
    try {
      const track = await this.getTrackInfo({ eid: query.eid });

      if (!track || !track.audio)
        throw new NotFoundException("Track not found");

      const secret =
        this.config.getOrThrow<string>("SIGNED_URL_SECRET") + query.eid;

      const isValid = this.crypto.verifySignedUrl({
        url: new URLSearchParams({
          eid: query.eid,
          expires: String(query.expires),
          token: query.token,
        }).toString(),
        secret,
      });

      if (!isValid) {
        throw new UnauthorizedException("Invalid or expired link");
      }

      return track;
    } catch (error) {
      throw error;
    }
  }
}
