import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { SearchService } from "./search.service";
import { SearchTrackDto } from "./dto/saetch-track.dto";
import { GuestGuard } from "@/common/guards/guest.guard";

@UseGuards(GuestGuard)
@Controller("search")
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Post("track")
  async searchTrack(@Body() body: SearchTrackDto) {
    return this.searchService.searchTrack(body);
  }
}
