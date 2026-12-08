/// <reference types="jest" />
import type { ReactElement } from 'react';
import { act } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/** A fresh query cache per render (no retries), so tests never share API answers. */
export function withQueries(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return <QueryClientProvider client={client}>{ui}</QueryClientProvider>;
}

/** Lets the mocked API calls resolve and the screens re-render. */
export async function settle() {
  for (let i = 0; i < 3; i++) {
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
  }
}
