import { RawTrack } from "@aksai/common";
import { PrismaService } from "@aksai/database";
import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class DbQueryService {
  private readonly logger = new Logger(DbQueryService.name);

  constructor(private readonly prisma: PrismaService) {}
}
