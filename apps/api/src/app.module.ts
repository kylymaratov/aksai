import { Module } from "@nestjs/common";
import { ApiModule } from "./api/api.module";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { BullMqModule, PrismaModule, RedisModule } from "@aksai/database";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ApiModule,
    PrismaModule,
    RedisModule,
    BullMqModule,
  ],
})
export class AppModule {}
