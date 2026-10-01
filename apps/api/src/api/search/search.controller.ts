import { Body, Controller, Post } from "@nestjs/common";
import { SearchService } from "./search.service";
import { SearchTrackDto } from "./dto/saetch-track.dto";

@Controller("search")
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Post("track")
  async searchTrack(@Body() body: SearchTrackDto) {
    return this.searchService.searchTrack(body);
  }
}
