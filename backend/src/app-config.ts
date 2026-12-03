import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { json, type Application, type NextFunction, type Request, type Response } from 'express';
import { AuthConfig } from './auth/auth.config.js';
import { optimizationError, optimizationLimits } from './projects/optimization/optimization-limits.js';

export function configureApp(app: INestApplication) {
  const config = app.get(AuthConfig);
  const express = app.getHttpAdapter().getInstance() as Application;
  express.set('trust proxy', config.trustedProxies.length ? config.trustedProxies : false);
  const optimizationJson = json({ limit: optimizationLimits.payloadBytes });
  express.use(/^\/projects\/[^/]+\/resource-optimizations\/?$/i, (request: Request, response: Response, next: NextFunction) => {
    if (request.method !== 'POST') return next();
    response.setHeader('Cache-Control', 'no-store');
    if (!request.is('application/json')) {
      response.status(415).json({ statusCode: 415, code: 'OPTIMIZATION_JSON_REQUIRED', message: 'Yêu cầu tối ưu cần dùng JSON.' });
      return;
    }
    optimizationJson(request, response, (error?: { type?: string }) => {
      if (error?.type === 'entity.too.large') {
        const exception = optimizationError('OPTIMIZATION_LIMIT_EXCEEDED');
        response.status(exception.getStatus()).json(exception.getResponse());
      } else next(error);
    });
  });
  app.useGlobalPipes(validation());
}

function validation() {
  return new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    validationError: { target: false, value: false },
  });
}

export const loginValidation = validation();
