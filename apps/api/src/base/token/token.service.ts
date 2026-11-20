import { GuestTokenData } from "@/common/types/guest.types";
import { UserTokenData } from "@/common/types/user.types";
import { Injectable, Logger } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

@Injectable()
export class TokenService {
  private readonly logger = new Logger(TokenService.name);

  constructor(private readonly jwt: JwtService) {}

  async generate(data: UserTokenData | GuestTokenData) {
    const token = await this.jwt.signAsync({
      data,
    });

    return token;
  }
}
