import { Module } from "@nestjs/common";
import { UserController } from "./user.controller";
import { UserService } from "./user.service";
import { TokenService } from "@/base/token/token.service";

@Module({
  imports: [TokenService],
  controllers: [UserController],
  providers: [UserService],
})
export class UserModule {}
