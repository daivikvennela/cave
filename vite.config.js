import { cpSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  base: mode === 'portfolio' ? '/portfolio/' : './',
  plugins: [
    {
      name: 'copy-static-assets',
      closeBundle() {
        const from = resolve('static');
        const to = resolve('dist/static');
        if (existsSync(from)) cpSync(from, to, { recursive: true });
      }
    }
  ]
}));
