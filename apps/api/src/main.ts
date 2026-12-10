import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { APP_CONFIG, type AppConfig, startupSummary, swaggerEnabled } from './config/app-config.js';
import { configureApp } from './configure-app.js';

async function bootstrap() {
  const app = configureApp(await NestFactory.create<NestExpressApplication>(AppModule));
  const config = app.get<AppConfig>(APP_CONFIG);
  new Logger('Startup').log(startupSummary(config));

  // Swagger UI at /docs, development only (not in tests, staging or production).
  if (swaggerEnabled(config)) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('School ERP API').setVersion('v1').addBearerAuth().build(),
    );
    SwaggerModule.setup('docs', app, document);
  }

  // Browser clients (Expo web) on other origins. Native apps do not need CORS. Tokens travel in the
  // Authorization header, never cookies, so credentials stay off. Only listed origins are allowed;
  // development defaults to the Expo web dev server.
  const appEnv = config.appEnv;
  const origins = (
    process.env.CORS_ORIGINS ||
    (appEnv === 'development' ? 'http://localhost:8081,http://localhost:19006' : '')
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (origins.length > 0) {
    app.enableCors({
      origin: origins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Authorization', 'Content-Type', 'Idempotency-Key'],
      exposedHeaders: ['X-Request-Id'],
      credentials: false,
    });
  }

  await app.listen(process.env.API_PORT ?? 3000);
}
await bootstrap();
