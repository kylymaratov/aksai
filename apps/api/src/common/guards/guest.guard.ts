import { PrismaService } from "@aksai/database";
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Request } from "express";

@Injectable()
export class GuestGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request>();

    const visitorId = req.headers["visitorid"] as string;

    if (typeof visitorId !== "string")
      throw new UnauthorizedException(`VisitorId required`);

    const guest = await this.prisma.guest.findUnique({ where: { visitorId } });

    if (!guest)
      throw new UnauthorizedException(`Guest ${visitorId} not registered`);

    return true;
  }
}
