import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AuthPlanProvider } from './contexts/AuthPlanContext.tsx';
import { ThemeProvider } from './contexts/ThemeContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ThemeProvider>
    <AuthPlanProvider>
      <App />
    </AuthPlanProvider>
  </ThemeProvider>
);
