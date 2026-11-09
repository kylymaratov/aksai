import "./fix-bigint";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(new ValidationPipe());
  app.setGlobalPrefix("api");

  const config = app.get(ConfigService);

  const port = Number(config.getOrThrow<number>("PORT", 3000));

  await app.listen(port);
}
bootstrap();
