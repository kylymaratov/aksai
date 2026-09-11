import { Module, NestModule } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { SearchModule } from "./search/search.module";
import { TrackModule } from "./track/track.module";

@Module({
  imports: [AuthModule, SearchModule, TrackModule],
})
export class ApiModule {}
