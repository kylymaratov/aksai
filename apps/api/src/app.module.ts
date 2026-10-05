import { Module } from "@nestjs/common";
import { ApiModule } from "./api/api.module";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "@aksai/database";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ApiModule,
    PrismaModule,
  ],
})
export class AppModule {}
