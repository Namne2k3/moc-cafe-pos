import { cache } from '@/shared/api/query-client';
import { Messages } from '@/shared/ui/Messages';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ErrorBoundary } from './ErrorBoundary';
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={cache}>
        <BrowserRouter>
          {children}
          <Messages />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
