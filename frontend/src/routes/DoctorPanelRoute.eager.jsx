/**
 * Used ONLY by `npm run build:eager` (see vite.config.js) to produce the "before lazy loading"
 * build for the bundle-size comparison. The static import puts DoctorPanel into the main bundle.
 */
import DoctorPanel from '../pages/DoctorPanel.jsx';

export default DoctorPanel;
