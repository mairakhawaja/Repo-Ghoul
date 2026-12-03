import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app.js';
import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource-variable/nunito/wght.css';
import './styles.css';
import './number-pop-in.css';
import './motion.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
