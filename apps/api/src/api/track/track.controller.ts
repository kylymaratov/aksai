import { Controller, Get, Query, Req } from "@nestjs/common";
import { TrackService } from "./track.service";
import { GetTrackDataDto } from "./dto/track-data.dto";
import { GetSignedUrlDto } from "./dto/generate-url.dto";

@Controller("track")
export class TrackController {
  constructor(private readonly trackService: TrackService) {}

  @Get("metadata")
  getTrackData(@Query() query: GetTrackDataDto) {
    return this.trackService.getTrackInfo(query);
  }

  @Get("signedUrl")
  getSignedUrl(@Query() query: GetSignedUrlDto) {
    return this.trackService.getSignedUrl(query);
  }
}
