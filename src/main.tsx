import '@fontsource/oxanium/400.css'; import '@fontsource/oxanium/600.css'; import '@fontsource/oxanium/700.css'; import './ui/style.css';
import { createRoot } from 'react-dom/client'; import { initPortal } from './systems/portal';
// The portal must be ready first: settings and saves are read as the game loads.
await initPortal();
const { App } = await import('./ui/App');
createRoot(document.getElementById('app')).render(<App />);
