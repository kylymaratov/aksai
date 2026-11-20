import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { GenerateService } from "@/modules/generate/generate.service";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "@aksai/database";
import { GetTrackDataDto } from "./dto/get-track-data.dto";
import { getTrackData, getTracksFromRelated } from "@aksai/ytwrapper";
import { RawTrack } from "@aksai/common";
import { GetSignedUrlDto } from "./dto/get-signed-url.dto";
import { GetRelatedTracksDto } from "./dto/get-related-tracks.dto";
import { TrackContentType } from "@/common/types/common.types";
import { GetRandomTracksDto } from "./dto/get-random-tracks.dto";

@Injectable()
export class TrackService {
  private readonly logger = new Logger(TrackService.name);

  private readonly MIN_SIMILIAR_TRACKS = 3;

  constructor(
    private readonly generate: GenerateService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private async addTrackDownloadQueue(
    eid: string,
    type: TrackContentType,
  ): Promise<boolean> {
    try {
      const track = await this.getTrackInfo({ eid }).catch(() => null);

      if (!track) {
        this.logger.warn(`Track data not found or invalid for EID: ${eid}`);
        return false;
      }

      await this.prisma.downloadQueue.upsert({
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
      });

      return true;
    } catch (error) {
      this.logger.error(
        `Failed to add task type ${type} to queue for EID ${eid}, error: ${error}`,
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
        const added = await this.addTrackDownloadQueue(eid, type);
        if (!added) {
          throw new NotFoundException(
            "Track not found or invalid YouTube track ID",
          );
        }

        return {
          eid,
          status: "PROCESSING",
          message: `Track ${type} has been queued. Please try again later.`,
          signedUrl: null,
        };
      }

      if (queueItem.status !== "COMPLETED") {
        return {
          eid,
          status: queueItem.status,
          message: `Media (${type}) is currently ${queueItem.status.toLowerCase()}.`,
          signedUrl: null,
        };
      }

      const s3BaseUrl = this.config.getOrThrow<string>("S3_HOST");
      let secret = "";
      let path = "";

      if (type === "AUDIO") {
        secret = this.config.getOrThrow<string>("TRACK_SIGNED_SECRET");
        path += "s3/track/listen";
      }

      if (type === "CANVAS") {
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
        `Failed generate signed url for trackEid: ${eid}, type: ${type}, error: ${error}`,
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
}
