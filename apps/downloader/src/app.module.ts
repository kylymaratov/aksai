import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { BullMqModule, PrismaModule, RedisModule } from "@aksai/database";
import { DownloadService } from "./modules/download/download.service";
import { DownloadProcessor } from "./modules/download/download.processor";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    RedisModule,
    PrismaModule,
    BullMqModule,
  ],
  providers: [DownloadService, DownloadProcessor],
})
export class AppModule {}
