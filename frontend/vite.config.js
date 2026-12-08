import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const src = (p) => fileURLToPath(new URL(`./src/${p}`, import.meta.url));

/**
 * App.jsx imports DoctorPanel through the alias "@doctor-panel-route".
 *
 * - Normal build (`npm run build` / `npm run dev`): the alias points to DoctorPanelRoute.jsx,
 *   which uses React.lazy -> DoctorPanel becomes a separate JS chunk.
 * - Comparison build (`npm run build:eager`, i.e. --mode eager): the alias points to
 *   DoctorPanelRoute.eager.jsx, a static import -> DoctorPanel is inside the main bundle.
 *
 * This gives a reproducible "before vs after lazy loading" bundle-size comparison.
 */
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      '@doctor-panel-route': src(mode === 'eager' ? 'routes/DoctorPanelRoute.eager.jsx' : 'routes/DoctorPanelRoute.jsx'),
    },
  },
  server: { port: 5173 },
}));
