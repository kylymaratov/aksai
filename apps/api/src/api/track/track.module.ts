import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from "@nestjs/common";
import { TrackService } from "./track.service";
import { TrackController } from "./track.controller";
import { TrackMiddleware } from "./track.middleware";
import { CryptoModule } from "@/modules/crypto/crypto.module";

@Module({
  imports: [CryptoModule],
  controllers: [TrackController],
  providers: [TrackService],
})
export class TrackModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TrackMiddleware).forRoutes({
      path: "*",
      method: RequestMethod.ALL,
    });
  }
}
