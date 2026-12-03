import React from 'react';
import { ConfigProvider } from 'antd';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ComingSoonProvider } from '@/shared/ui';
import { appTheme } from './theme';

const queryClient = new QueryClient();

/** App-wide context: server-state cache, the antd theme and the "Coming soon" dialog. */
export const AppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <QueryClientProvider client={queryClient}>
    <ConfigProvider theme={appTheme}>
      <ComingSoonProvider>{children}</ComingSoonProvider>
    </ConfigProvider>
  </QueryClientProvider>
);
