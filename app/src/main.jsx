import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/base.css';
import './styles/settings.css';
import './styles/reader.css';
import './styles/chat.css';
import './styles/guide.css';

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
