import { Module } from "@nestjs/common";
import { TokenService } from "./token.service";
import { JwtModule, JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow("JWT_TOKEN_SECRET"),
      }),
    }),
  ],
  providers: [TokenService, ConfigService],
  exports: [TokenService],
})
export class TokenModule {}
