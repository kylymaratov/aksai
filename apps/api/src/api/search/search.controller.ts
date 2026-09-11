import { Body, Controller, Post } from "@nestjs/common";
import { SearchService } from "./search.service";
import { searchTracksByName } from "@aksai/ytwrapper";

@Controller("search")
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Post("track")
  async searchTrack(@Body() body: { query: string }) {
    const tracks = await searchTracksByName({
      query: body.query ?? "",
      limit: 10,
    });

    return tracks;
  }
}
