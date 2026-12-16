import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/server.js'],
  format: ['esm'],
  target: 'node26',
  platform: 'node',
  clean: true,
  sourcemap: true,
  noExternal: ['@app/shared'],
});
