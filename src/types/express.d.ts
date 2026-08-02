// src/types/express.d.ts
import { Logger } from 'pino';

declare global {
  namespace Express {
    // Estende a interface Request padrão do Express
    interface Request {
      log: Logger;
    }
  }
}
