import { Global, Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { BullMqService } from "./bullmq.service";

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          url: config.getOrThrow<string>("REDIS_URL"),
        },
      }),
    }),

    BullModule.registerQueue({
      name: "downloads",
    }),
  ],
  providers: [BullMqService],
  exports: [BullMqService],
})
export class BullMqModule {}
