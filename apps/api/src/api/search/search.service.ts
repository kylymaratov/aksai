import { searchTrackByName } from "@aksai/ytwrapper";
import { Injectable } from "@nestjs/common";
import { SearchTrackDto } from "./dto/saetch-track.dto";
import { SearchMapper } from "./search.mapper";
import { PrismaService } from "@aksai/database";

@Injectable()
export class SearchService {
  constructor(
    private readonly searchMapper: SearchMapper,
    private readonly prisma: PrismaService,
  ) {}

  async searchTrack(body: SearchTrackDto) {
    const { query, limit = 10 } = body;

    const tracks = await searchTrackByName({
      query,
      limit,
    });

    if (tracks && tracks.length > 0) {
      for (const trackData of tracks) {
        const eid = trackData.eid;
        if (!eid) continue;

        await this.prisma.track
          .upsert({
            where: { eid },
            create: {
              eid: eid,
              metadata: {
                create: {
                  title: trackData.title,
                  artist: trackData.artist ?? null,
                  thumbnail: trackData.thumbnail ?? null,
                  rawTitle: trackData.rawTitle ?? trackData.title,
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
                  rawTitle: trackData.rawTitle ?? trackData.title,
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
          })
          .catch((err) => {
            console.error(`Failed to cache search track ${eid}:`, err);
          });
      }
    }

    return this.searchMapper.toSearchMap(query, tracks as any);
  }
}
