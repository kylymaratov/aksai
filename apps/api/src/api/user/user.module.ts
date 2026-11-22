import { Module } from "@nestjs/common";
import { UserController } from "./user.controller";
import { UserService } from "./user.service";
import { TokenService } from "@/base/token/token.service";
import { UtilsModule } from "@/base/utils/utils.module";

@Module({
  imports: [TokenService, UtilsModule],
  controllers: [UserController],
  providers: [UserService],
})
export class UserModule {}
