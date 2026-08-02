// src/config/logger.ts
import pino from 'pino';

// 1. Centraliza as configurações do ambiente para evitar repetição de código
const isProduction = process.env.NODE_ENV === 'production';
const logLevel = process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug');

const logger = pino({
  // Define o nível mínimo de log que será exibido (ex: em produção ignora 'debug')
  level: logLevel,

  // 2. SEGURANÇA: Remove dados sensíveis das propriedades do log de forma automática
  redact: {
    paths: ['req.headers.authorization', 'password', 'token', 'body.password', 'body.token'],
    censor: '***[REDACTED]***',
  },

  // 3. Formato padrão de data legível para produção (ISO String)
  timestamp: pino.stdTimeFunctions.isoTime,

  // 4. Configuração visual do terminal (Apenas para Desenvolvimento)
  transport: !isProduction
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true, // Adiciona cores aos níveis de log (Ex: vermelho para erro)
          ignore: 'pid,hostname', // Remove dados poluentes e desnecessários do terminal local
          translateTime: 'SYS:yyyy-mm-dd HH:MM:ss.l', // Formata a data de forma amigável no seu terminal
        },
      }
    : undefined, // Em produção, exporta JSON puro em uma única linha (padrão ideal para Datadog, Kibana, AWS CloudWatch)
});

export default logger;
