import { lazy } from 'react';

/**
 * React.lazy + dynamic import(): Vite/Rollup emits DoctorPanel (and anything only it uses)
 * as a separate JS chunk that the browser downloads only when /doctor is first rendered.
 */
const DoctorPanel = lazy(() => import('../pages/DoctorPanel.jsx'));

export default DoctorPanel;
