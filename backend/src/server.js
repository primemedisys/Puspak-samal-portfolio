import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { seedUsers } from './utils/seedUsers.js';
import { seedCategories } from './models/Category.js';
import { seedPortfolio } from './utils/seedPortfolio.js';
import { startCallSync, stopCallSync } from './services/callSyncService.js';
import app from './app.js';

try {
  await connectDB();
  await seedUsers();
  await seedCategories();
  await seedPortfolio();
} catch (err) {
  console.error('Startup failed:', err.message);
  process.exit(1);
}

const server = app.listen(env.port, () => {
  console.log(`API listening on http://localhost:${env.port}/api/v1 (${env.nodeEnv})`);
  console.log(`Allowed frontend origins: ${env.frontendUrls.join(', ')}`);
  startCallSync();
});

const shutdown = (signal) => {
  console.log(`${signal} received – shutting down.`);
  stopCallSync();
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
