import { Controller, Get, Post, Query, Req, Res } from "@nestjs/common";
import { TrackService } from "./track.service";
import { ListenTrackDto } from "./dto/listen-track.dto";
import { GenerateTrackUrlDto } from "./dto/generate-url.dto";
import type { Request, Response } from "express";

@Controller("track")
export class TrackController {
  constructor(private readonly trackService: TrackService) {}

  @Get("generate")
  generateUrl(@Req() req: Request, @Query() query: GenerateTrackUrlDto) {
    return this.trackService.generateUrl(req, query);
  }

  @Get("listen")
  async listenTrack(
    @Req() req: Request,
    @Res() res: Response,
    @Query() query: ListenTrackDto,
  ) {
    const stream = await this.trackService.getTrackStream(query);

    stream.pipe(res);
  }
}
