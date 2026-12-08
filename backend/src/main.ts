import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { Express, Request, Response } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function createConfiguredApp() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  const expressApp = app.getHttpAdapter().getInstance() as Express;
  expressApp.set('trust proxy', 1);

  app.setGlobalPrefix('api/v1');
  app.use(helmet());

  const corsOrigin = config.get<string>('CORS_ORIGIN', 'http://localhost:3000');
  const origins = corsOrigin.split(',').map((s) => s.trim());
  app.enableCors({
    origin: origins.includes('*') ? true : origins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
  return { app, config, expressApp };
}

let cachedServerPromise: Promise<Express> | null = null;

async function getServerlessHandler(): Promise<Express> {
  if (!cachedServerPromise) {
    cachedServerPromise = createConfiguredApp().then(async ({ app, expressApp }) => {
      await app.init();
      return expressApp;
    });
  }
  return cachedServerPromise;
}

export default async function handler(req: Request, res: Response) {
  const server = await getServerlessHandler();
  return server(req, res);
}

async function bootstrap() {
  const { app, config } = await createConfiguredApp();
  const port = config.get<number>('PORT', 4000);
  await app.listen(port);
  console.log(`Multi-School ERP API running on http://localhost:${port}/api/v1`);
}

if (!process.env.VERCEL && require.main === module) {
  void bootstrap();
}
