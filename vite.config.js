import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function copyStaticFolders() {
  return {
    name: 'copy-static-archive-assets',
    apply: 'build',
    closeBundle(error) {
      if (error) return;
      const distDir = path.resolve(__dirname, 'dist');
      const folders = ['images', 'css', 'js'];
      for (const folder of folders) {
        const srcPath = path.resolve(__dirname, folder);
        const destPath = path.resolve(distDir, folder);
        if (fs.existsSync(srcPath)) {
          fs.cpSync(srcPath, destPath, { recursive: true, force: true });
        }
      }
      const nojekyllSrc = path.resolve(__dirname, '.nojekyll');
      if (fs.existsSync(nojekyllSrc)) {
        fs.copyFileSync(nojekyllSrc, path.resolve(distDir, '.nojekyll'));
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [copyStaticFolders()],
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
