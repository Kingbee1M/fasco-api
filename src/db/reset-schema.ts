import 'reflect-metadata';
import { DataSource } from 'typeorm';

if (process.env.NODE_ENV !== 'production') {
  try {
    process.loadEnvFile('.env');
  } catch {
    // Ignore missing .env when env vars are injected by the host.
  }
}

const useSsl =
  process.env.DB_SSL === 'true' ||
  Boolean(process.env.DATABASE_URL?.includes('render.com'));

const AppDataSource = new DataSource(
  process.env.DATABASE_URL
    ? {
        type: 'postgres',
        url: process.env.DATABASE_URL,
        entities: ['dist/**/*.entity.js'],
        synchronize: false,
        ssl: useSsl ? { rejectUnauthorized: false } : false,
      }
    : {
        type: 'postgres',
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        username: process.env.DB_USERNAME ?? 'postgres',
        password: process.env.DB_PASSWORD,
        database: process.env.DB_DATABASE ?? 'fasco',
        entities: ['dist/**/*.entity.js'],
        synchronize: false,
        ssl: useSsl ? { rejectUnauthorized: false } : false,
      },
);

async function reset() {
  await AppDataSource.initialize();
  await AppDataSource.dropDatabase();
  await AppDataSource.synchronize();
  await AppDataSource.destroy();
  console.log('Database schema dropped and synced cleanly from entities.');
}

reset().catch((err) => {
  console.error('Schema reset failed:', err);
  process.exit(1);
});
