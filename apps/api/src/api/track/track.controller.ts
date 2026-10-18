import {
  ConflictException,
  Controller,
  Get,
  InternalServerErrorException,
  NotFoundException,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { TrackService } from "./track.service";
import { ListenTrackDto } from "./dto/listen-track.dto";
import { GenerateTrackUrlDto } from "./dto/generate-url.dto";
import type { Request, Response } from "express";
import { createReadStream, statSync } from "fs";
import { GetTrackClipDto } from "./dto/track-clip.dto";
import { ListenTrackGuard } from "./guards/listen-track.guard";
import { WatchClipGuard } from "./guards/watch-clip.guard";

@Controller("track")
export class TrackController {
  constructor(private readonly trackService: TrackService) {}

  @Get("generate")
  generateUrl(@Req() req: Request, @Query() query: GenerateTrackUrlDto) {
    return this.trackService.generateUrl(req, query);
  }

  @UseGuards(WatchClipGuard)
  @Get("watch")
  async watchTrackClip(
    @Req() req: Request,
    @Res() res: Response,
    @Query() query: GetTrackClipDto,
  ) {
    const track = await this.trackService.getTrackInfo(query);

    const task = await this.trackService.checkTrackStatus(track, "CLIP");

    if (!task || task.status !== "COMPLETED") {
      throw new ConflictException({
        status: task?.status ?? "NOT_FOUND",
        message: "Track clip is not ready",
      });
    }

    if (!track.clip) {
      throw new NotFoundException("Track clip file not found");
    }

    return createReadStream(track.clip.filepath).pipe(res);
  }

  @UseGuards(ListenTrackGuard)
  @Get("listen")
  async listenTrack(
    @Req() req: Request,
    @Res() res: Response,
    @Query() query: ListenTrackDto,
  ) {
    const track = await this.trackService.getTrackInfo(query);

    const task = await this.trackService.checkTrackStatus(track, "AUDIO");

    if (!task || task.status !== "COMPLETED") {
      throw new ConflictException({
        status: task?.status ?? "NOT_FOUND",
        message: "Track audio is not ready",
      });
    }

    if (!track.audio) {
      throw new NotFoundException("Track audio file not found");
    }

    const range = req.headers.range;
    const filepath = track.audio.filepath;
    const ext = track.audio.ext;
    const filesize = track.audio.filesize;

    const size = Number(filesize) || statSync(filepath).size;

    if (!range) {
      res.status(200);
      res.set({
        "Content-Length": size,
        "Content-Type": `audio/${ext}`,
        "Accept-Ranges": "bytes",
      });

      return createReadStream(filepath).pipe(res);
    }

    const match = range.match(/bytes=(\d*)-(\d*)/);

    if (!match) {
      return res.status(416).end();
    }

    const start = match[1] ? Number(match[1]) : 0;
    const end = match[2] ? Number(match[2]) : size - 1;

    if (start >= size || end >= size || start > end) {
      res.set("Content-Range", `bytes */${filesize}`);
      return res.status(416).end();
    }

    const chunkSize = end - start + 1;

    res.status(206);
    res.set({
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": `audio/${ext}`,
    });

    return createReadStream(filepath, {
      start,
      end,
    }).pipe(res);
  }
}
