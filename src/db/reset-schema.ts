import { DataSource } from 'typeorm';

process.loadEnvFile('.env');
const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME ?? 'postgres',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE ?? 'fasco',
  entities: ['dist/**/*.entity.js', 'src/**/*.entity.ts'],
  synchronize: false,
});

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
