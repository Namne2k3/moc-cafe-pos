import '@fontsource-variable/lora';
import '@fontsource-variable/manrope';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@tabler/core/dist/css/tabler.min.css';
import { createRoot } from 'react-dom/client';
import { AppProviders } from './app/providers/AppProviders';
import { RootRoutes } from './app/router/RootRoutes';
import './app/styles/index.css';

createRoot(document.getElementById('root')!).render(
  <AppProviders>
    <RootRoutes />
  </AppProviders>,
);
