import { Module } from "@nestjs/common";
import { ApiModule } from "./api/api.module";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { PrismaModule, RedisModule } from "@aksai/database";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ApiModule,
    PrismaModule,
    RedisModule,
  ],
})
export class AppModule {}
