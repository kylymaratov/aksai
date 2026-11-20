import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const adapter = new PrismaPg({
      connectionString: new ConfigService().getOrThrow("DATABASE_URL"),
    });

    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log(`Database successfully connected`);
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
