import { Injectable, Logger } from "@nestjs/common";
import { RegisterUserDto } from "./dto/register-user.dto";
import { RegisterGuestDto } from "./dto/register-guest.dto";
import { PrismaService } from "@aksai/database";
import bcrypt from "bcrypt";

@Injectable()
export class AuthService {
  private readonly PASSWORD_SALT_ROUND = 12;

  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly prisma: PrismaService) {}

  async registerGuest(body: RegisterGuestDto) {
    const { visitorId } = body;

    try {
      const guest = await this.prisma.guest.findUnique({
        where: { visitorId },
      });

      if (!guest) {
        await this.prisma.guest.create({
          data: {
            visitorId,
          },
        });

        this.logger.log(`Guest ${visitorId} successfully registered`);
      }

      return `Guest successfully registered`;
    } catch (error) {
      throw error;
    }
  }

  async registerUser(body: RegisterUserDto) {
    const { email, password } = body;

    try {
      const user = await this.prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        const hashedPassword = await bcrypt.hash(
          password,
          this.PASSWORD_SALT_ROUND,
        );

        await this.prisma.user.create({
          data: {
            email,
            password: hashedPassword,
          },
        });

        this.logger.log(`User ${email} successfully registered`);
      }

      return `Successfully registered`;
    } catch (error) {
      throw error;
    }
  }
}
