import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import fs from 'fs';
import path from 'path';

async function run() {
  console.log('--- شروع کامپایل افزونه VaultLock ---');

  // ۱. ساخت صفحات رابط کاربری Popup و Options
  console.log('۱. در حال ساخت صفحات UI (popup.html و options.html)...');
  await build({
    configFile: false,
    plugins: [react()],
    css: {
      postcss: {
        plugins: [tailwindcss(), autoprefixer()],
      },
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      rollupOptions: {
        input: {
          popup: path.resolve('popup.html'),
          options: path.resolve('options.html'),
        },
        output: {
          entryFileNames: 'assets/[name].js',
          chunkFileNames: 'assets/[name].js',
          assetFileNames: 'assets/[name].[ext]',
        },
      },
    },
  });

  // ۲. ساخت سرویس ورکر بک‌گراند
  console.log('۲. در حال ساخت Service Worker پس‌زمینه (background.js)...');
  await build({
    configFile: false,
    build: {
      outDir: 'dist',
      emptyOutDir: false,
      lib: {
        entry: path.resolve('src/background/index.ts'),
        name: 'Background',
        formats: ['es'],
        fileName: () => 'background.js',
      },
    },
  });

  // ۳. ساخت Content Script
  console.log('۳. در حال ساخت Content Script تعامل با صفحات وب (content.js)...');
  await build({
    configFile: false,
    build: {
      outDir: 'dist',
      emptyOutDir: false,
      lib: {
        entry: path.resolve('src/content/index.ts'),
        name: 'ContentScript',
        formats: ['iife'],
        fileName: () => 'content.js',
      },
    },
  });

  // ۴. کپی manifest.json و آیکون‌ها
  console.log('۴. در حال انتقال manifest.json و آیکون‌ها به پوشه dist...');
  fs.copyFileSync('manifest.json', 'dist/manifest.json');
  if (fs.existsSync('public/icons')) {
    fs.cpSync('public/icons', 'dist/icons', { recursive: true });
  }

  console.log('✓ ساخت و پکیج افزونه با موفقیت به پایان رسید!');
}

run().catch((err) => {
  console.error('خطا در فرآیند بیلد:', err);
  process.exit(1);
});
