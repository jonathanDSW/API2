// src/server.ts
import 'dotenv/config';
import app from './app.js';
import logger from './config/logger.js';
import { connectDatabase, disconnectDatabase } from './config/database.js'; // Importação do disconnect adicionada

const PORT: number = Number(process.env.PORT) || 3000;

async function bootstrap(): Promise<void> {
  // 1. Inicializa o banco de dados antes de abrir a porta HTTP
  await connectDatabase();

  const server = app.listen(PORT, () => {
    logger.info(`🚀 Servidor rodando com sucesso em http://localhost:${PORT}`);
  });

  // 2. DESLIGAMENTO GRACIOSO (Graceful Shutdown)
  // Função que limpa os recursos do sistema antes de fechar a API
  const gracefulShutdown = async (signal: string) => {
    logger.info(`\n⚠️ Sinal de encerramento recebido (${signal}). Iniciando fechamento seguro...`);

    // Para de receber novas requisições HTTP
    server.close(async () => {
      logger.info('🛑 Servidor HTTP encerrado.');

      // Desconecta o Prisma de forma limpa do PostgreSQL da VM
      await disconnectDatabase();

      logger.info('👋 Processo finalizado com sucesso.');
      process.exit(0);
    });

    // Força a finalização após 10 segundos se o fechamento limpo falhar
    setTimeout(() => {
      logger.error('💥 Fechamento forçado devido ao tempo limite (Timeout).');
      process.exit(1);
    }, 10000);
  };

  // Escuta os sinais de parada do terminal (Ctrl+C ou comando de kill)
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
}

// 3. CAPTURA DE ERROS CRÍTICOS GLOBAIS
// Captura promessas rejeitadas que não tinham um bloco try/catch por perto
process.on('unhandledRejection', (reason: Error) => {
  logger.fatal(reason, '💥 Erro Crítico não tratado (Unhandled Rejection)');
  // Em produção, o recomendado aqui é disparar o gracefulShutdown e reiniciar o container/processo
  process.exit(1);
});

// Captura erros fatais síncronos que passariam batidos e derrubariam o Node de forma feia
process.on('uncaughtException', (error: Error) => {
  logger.fatal(error, '💥 Exceção Crítica não tratada (Uncaught Exception)');
  process.exit(1);
});

bootstrap();
