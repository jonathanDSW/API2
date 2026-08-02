// src/config/database.ts
import { PrismaClient, Prisma } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import logger from './logger.js';

// 1. Cria o pool de conexão do driver do PostgreSQL usando a URL do .env
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

// 2. Cria o Driver Adapter exigido pelo Prisma 7
const adapter = new PrismaPg(pool);

// 3. Instancia o cliente passando o adaptador e configurando os logs
const prisma = new PrismaClient({
  adapter, // Injeção obrigatória no Prisma 7 para conexões diretas
  log: [
    { emit: 'event', level: 'query' },
    { emit: 'event', level: 'error' },
    { emit: 'event', level: 'warn' },
  ],
});

// Redireciona os logs do Prisma para o Pino (Apenas em Dev)
if (process.env.NODE_ENV === 'development') {
  prisma.$on('query', (e: Prisma.QueryEvent) => {
    logger.debug(
      { query: e.query, params: e.params, duration: `${e.duration}ms` },
      '🗄️ [PRISMA] Query Executada'
    );
  });

  prisma.$on('warn', (e: Prisma.LogEvent) => {
    logger.warn({ message: e.message }, '⚠️ [PRISMA] Aviso');
  });
}

prisma.$on('error', (e: Prisma.LogEvent) => {
  logger.error({ message: e.message }, '💥 [PRISMA] Erro de Banco de Dados');
});

/**
 * Testar a conexão física com a VM Ubuntu
 */
export async function connectDatabase(): Promise<void> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    logger.info('🗄️ [DATABASE] Conexão com PostgreSQL estabelecida com sucesso.');
  } catch (error) {
    logger.fatal({ err: error }, '💥 [DATABASE] Erro crítico ao conectar no banco.');
    process.exit(1);
  }
}

/**
 * Fecha as conexões do Prisma e do Pool de forma limpa
 */
export async function disconnectDatabase(): Promise<void> {
  try {
    await prisma.$disconnect();
    await pool.end(); // Fecha o pool de conexões do driver pg também
    logger.info('🗄️ [DATABASE] Conexão com o PostgreSQL encerrada com segurança.');
  } catch (error) {
    logger.error({ err: error }, '💥 [DATABASE] Erro ao fechar a conexão com o banco.');
  }
}

export default prisma;
