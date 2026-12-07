import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {fileURLToPath} from 'node:url';
export default defineConfig({base:'./',envFile:false,resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}},plugins:[react(),tailwindcss()],server:{watch:{ignored:['**/.sunny-dev/**','**/.superpowers/**','**/release*/**']}},build:{chunkSizeWarningLimit:1800,rollupOptions:{input:{main:'index.html',recovery:'recovery-reader.html'}}}});
