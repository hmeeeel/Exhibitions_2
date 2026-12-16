import { WS_ROUTE } from '@app/shared';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const SERVER_URL = 'http://localhost:3000';
const CLIENT_PORT = 5173;

export default defineConfig({
  plugins: [react()],
  server: {
    port: CLIENT_PORT,
    strictPort: true,
    proxy: {
      '/api': SERVER_URL,
      [WS_ROUTE]: { target: SERVER_URL, ws: true },
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'mantine', test: /node_modules\/@mantine/ },
            { name: 'react', test: /node_modules\/(react|react-dom|react-router|scheduler)\// },
            { name: 'vendor', test: /node_modules/ },
          ],
        },
      },
    },
  },
});
