import React from 'react';
import { createRoot } from 'react-dom/client';
// Inter 3.19 — the version the Figma file uses (no optical-size axis)
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import './styles/cms.css';
import { App } from './App.jsx';

// ?screen=<id> opens one scenario (press ? for the list)
const params = new URLSearchParams(location.search);
createRoot(document.getElementById('root')).render(<App initial={params.get('screen')} />);
