// src/app.ts
import express, { type Application, type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { pinoHttp } from 'pino-http';

// 1. Correção de import: Em TypeScript puro (antes de compilar), importamos sem o ".js"
import logger from './config/logger.js';

const app: Application = express();

// --- MIDDLEWARES DE SEGURANÇA E PERFORMANCE ---
app.use(helmet());
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || '*', // Segurança: Restringe quem pode acessar a API
    credentials: true, // Permite o envio de cookies/headers seguros entre domínios
  })
);

// 2. Isolamento do Limiter: Evita ataques de força bruta e negação de serviço (DoS)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  limit: 100, // Substitui 'max' (depreciado em versões novas do rate-limit)
  standardHeaders: 'draft-7', // Define os headers modernos de limite de requisições
  legacyHeaders: false,
  message: { success: false, message: 'Muitas requisições, tente novamente mais tarde.' },
});
app.use(limiter);

// --- MIDDLEWARES DE PARSING E UTILITÁRIOS ---
app.use(compression());
app.use(express.json({ limit: '10mb' })); // Segurança: Evita ataques enviando payloads gigantes de JSON
app.use(cookieParser());

// 3. Logger de Requisições: Injeta o req.log automaticamente usando seu logger customizado
app.use(
  pinoHttp({
    logger,
    // Opcional: Personaliza a mensagem que aparece no console para cada requisição HTTP
    customSuccessMessage: (req, res) =>
      `${req.method} ${req.url} finalizado com status ${res.statusCode}`,
    customErrorMessage: (req, res, err) =>
      `${req.method} ${req.url} falhou com erro: ${err.message}`,
  })
);

// --- ROTAS ---
app.get('/', (req: Request, res: Response) => {
  // Exemplo de uso do req.log configurado no passo anterior
  req.log.info('Rota raiz acessada com sucesso');
  res.json({ success: true, message: 'API2 está no ar' });
});

// 4. TRATAMENTO GLOBAL DE ERROS: Evita que a API caia/trave se acontecer um erro inesperado
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  req.log.error(err); // Registra o erro detalhado com o Pino

  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Erro interno do servidor.' : err.message, // Não exibe a stack de erro interna para o usuário final em produção
  });
});

export default app;
