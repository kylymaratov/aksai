import { Controller, Get, Param, Query, Req, UseGuards } from "@nestjs/common";
import { TrackService } from "./track.service";
import { GetTrackDataDto } from "./dto/get-track-data.dto";
import { GetSignedUrlDto } from "./dto/get-signed-url.dto";
import { GetRelatedTracksDto } from "./dto/get-related-tracks.dto";
import { GetRandomTracksDto } from "./dto/get-random-tracks.dto";
import { GuestGuard } from "@/common/guards/guest.guard";
import { ListenTrackDto } from "./dto/listen-track.dto";

@Controller("track")
export class TrackController {
  constructor(private readonly trackService: TrackService) {}

  @Get("listen")
  async listenTrack(@Query() query: ListenTrackDto) {
    const track = await this.trackService.verifyUrlToListen(query);
  }

  @Get("metadata")
  getTrackData(@Query() query: GetTrackDataDto) {
    return this.trackService.getTrackInfo(query);
  }

  @Get("signedUrl")
  getSignedUrl(@Query() query: GetSignedUrlDto) {
    return this.trackService.getSignedUrl(query);
  }

  @Get(":trackEid/related")
  getRelatedTracks(@Param() param: GetRelatedTracksDto) {
    return this.trackService.getRelatedTracks(param);
  }

  @Get("random")
  getRandomTracks(@Query() query: GetRandomTracksDto) {
    return this.trackService.getRandomTracks(query);
  }
}
