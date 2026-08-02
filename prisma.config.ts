// prisma.config.ts
import { defineConfig, env } from 'prisma/config';
import { config } from 'dotenv';

config();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: env('DATABASE_URL'), // Apenas o seu banco api_db principal aqui
  },
});
