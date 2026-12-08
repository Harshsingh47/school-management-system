import type { Request, Response } from 'express';
// Import compiled NestJS bundle (built with tsc emitDecoratorMetadata via `npm run build`)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mainModule = require('../dist/main') as {
  default: (req: Request, res: Response) => Promise<unknown>;
};

export default function handler(req: Request, res: Response) {
  return mainModule.default(req, res);
}
