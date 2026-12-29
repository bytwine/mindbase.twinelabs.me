import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1];
  const isProjectPagesBuild =
    process.env.GITHUB_ACTIONS === 'true' &&
    Boolean(repositoryName) &&
    !repositoryName?.endsWith('.github.io') &&
    !process.env.PAGES_CUSTOM_DOMAIN;

  return {
    base: isProjectPagesBuild && repositoryName ? `/${repositoryName}/` : '/',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
  };
});
