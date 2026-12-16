import { defineConfig } from 'drizzle-kit';
import { config } from './src/config.js';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.js',
  out: './drizzle',
  dbCredentials: { url: config.DATABASE_URL },
  strict: true,
  verbose: true,
});
