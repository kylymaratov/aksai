import { Controller, Get, Query, Req } from "@nestjs/common";
import { TrackService } from "./track.service";
import { GenerateTrackUrlDto } from "./dto/generate-url.dto";
import type { Request } from "express";
import { GetTrackDataDto } from "./dto/track-data.dto";

@Controller("track")
export class TrackController {
  constructor(private readonly trackService: TrackService) {}

  @Get("metadata")
  getTrackData(@Query() query: GetTrackDataDto) {
    return this.trackService.getTrackInfo(query);
  }

  @Get("signedUrl")
  generateUrl(@Query() query: GenerateTrackUrlDto) {
    return this.trackService.generateUrl(query);
  }
}
