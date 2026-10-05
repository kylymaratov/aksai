import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from "@nestjs/common";
import { TrackService } from "./track.service";
import { TrackController } from "./track.controller";
import { TrackMapper } from "./track.mapper";
import { GeneratModule } from "../../modules/generate/generate.module";
import { TrackMiddleware } from "./track.middleware";

@Module({
  imports: [GeneratModule],
  controllers: [TrackController],
  providers: [TrackService, TrackMapper],
})
export class TrackModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TrackMiddleware).forRoutes({
      path: "/api/track/listen",
      method: RequestMethod.GET,
    });
  }
}
