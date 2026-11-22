import { UserType } from "@/common/types/user.types";
import { Injectable, Logger } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { createHash, randomBytes } from "crypto";

export interface GenerateTokenData {
  id: string;
  type: UserType;
  sessionId: string;
}

@Injectable()
export class TokenService {
  constructor(private readonly jwt: JwtService) {}

  async generateAccessToken(data: GenerateTokenData) {
    return this.jwt.signAsync(data, {
      expiresIn: "15m",
    });
  }

  generateRefreshToken() {
    const token = randomBytes(32).toString("hex");

    const hash = createHash("sha256").update(token).digest("hex");

    return { token, hash };
  }

  async verify(token: string) {
    return await this.jwt.verifyAsync(token);
  }
}
