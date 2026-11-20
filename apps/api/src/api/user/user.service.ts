import { DeviceType, PrismaService, RedisService } from "@aksai/database";
import { Injectable, Logger } from "@nestjs/common";
import { RegisterGuestDto } from "./dto/register-guest.dto";
import { Request } from "express";
import { UAParser } from "ua-parser-js";
import { TokenService } from "@/base/token/token.service";
import { RegisterUserDto } from "./dto/register-user.dto";
import bcrypt from "bcrypt";

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly token: TokenService,
  ) {}

  private detectDevice(userAgent: string): DeviceType {
    const parser = new UAParser(userAgent);

    return parser.getDevice().type as DeviceType;
  }

  async registerGuest(req: Request, body: RegisterGuestDto) {
    const { visitorId } = body;
    const userAgent = req.headers["user-agent"] as string;

    try {
      const candidate = await this.prisma.guest.findUnique({
        where: { visitorId },
        include: { sessions: true },
      });

      if (!candidate) {
        const newGuest = await this.prisma.$transaction(async (tx) => {
          const guest = await tx.guest.create({
            data: {
              visitorId,
            },
          });

          const session = await tx.session.create({
            data: {
              userAgent,
              deviceType: this.detectDevice(userAgent) ?? "OTHER",
              sessionToken: await this.token.generate({ visitorId }),
              guestId: guest.id,
            },
          });

          this.logger.log(
            `Guest ${visitorId} successfully registered on system`,
          );

          return { guest, session };
        });

        return newGuest;
      }

      return candidate;
    } catch (error) {
      throw error;
    }
  }

  async registerUser(req: Request, body: RegisterUserDto) {
    const { email, password } = body;
    const userAgent = req.headers["user-agent"] as string;

    try {
      const candidate = await this.prisma.user.findUnique({
        where: { email },
        include: { sessions: true },
      });

      if (!candidate) {
        const newUser = await this.prisma.$transaction(async (tx) => {
          const hashedPassword = await bcrypt.hash(password, 12);

          const user = await tx.user.create({
            data: {
              email,
              password: hashedPassword,
            },
          });

          const session = await tx.session.create({
            data: {
              userAgent,
              deviceType: this.detectDevice(userAgent) ?? "OTHER",
              sessionToken: await this.token.generate({ email }),
              guestId: user.id,
            },
          });

          return { user, session };
        });

        this.logger.log(`User ${email} successfully registered on system`);

        return newUser;
      }

      return candidate;
    } catch (error) {
      throw error;
    }
  }
}
