import { searchTrackByName } from "@aksai/ytwrapper";
import { Injectable } from "@nestjs/common";
import { SearchTrackDto } from "./dto/saetch-track.dto";

@Injectable()
export class SearchService {
  async searchTrack(body: SearchTrackDto) {
    const { query, limit } = body;
    const tracks = await searchTrackByName({
      query,
      limit,
    });

    return tracks;
  }
}
