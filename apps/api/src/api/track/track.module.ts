import { Module } from "@nestjs/common";
import { TrackService } from "./track.service";
import { TrackController } from "./track.controller";
import { TrackMapper } from "./track.mapper";
import { GeneratModule } from "../../modules/generate/generate.module";

@Module({
  imports: [GeneratModule],
  controllers: [TrackController],
  providers: [TrackService, TrackMapper],
})
export class TrackModule {}
