import { searchTrackByName } from "@aksai/ytwrapper";
import { Injectable } from "@nestjs/common";
import { SearchTrackDto } from "./dto/saetch-track.dto";
import { SearchMapper } from "./search.mapper";

@Injectable()
export class SearchService {
  constructor(private readonly searchMapper: SearchMapper) {}

  async searchTrack(body: SearchTrackDto) {
    const { query, limit } = body;

    const tracks = await searchTrackByName({
      query,
      limit,
    });

    return this.searchMapper.toSearchMap(query, tracks as any);
  }
}
