import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

function getCorsOrigins(frontendUrl?: string) {
  if (!frontendUrl || frontendUrl === "*") {
    return true;
  }

  return frontendUrl.split(",").map((origin) => origin.trim()).filter(Boolean);
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const port = config.get<number>("PORT", 4000);

  app.setGlobalPrefix("api");
  app.enableCors({
    origin: getCorsOrigins(config.get<string>("FRONTEND_URL")),
    credentials: true
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true
    })
  );

  await app.listen(port);
}

void bootstrap();
