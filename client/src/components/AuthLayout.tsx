import type { PropsWithChildren } from 'react';

import { useBranding } from '../contexts/useBranding';
import { AppLogo } from './AppLogo';
import { AppVersion } from './AppVersion';
import { Card, CardContent } from './ui/Card';

export function AuthLayout({
  title,
  description,
  children,
}: PropsWithChildren<{ title: string; description: string }>) {
  const { appName } = useBranding();
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-[26rem] min-w-0">
        <div className="mb-5 flex items-center gap-2.5">
          <AppLogo className="size-9" />
          <span className="min-w-0 font-semibold tracking-tight break-words">{appName}</span>
        </div>
        <Card>
          <CardContent className="p-6 sm:p-8">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-1 mb-6 text-sm break-words text-gray-600 dark:text-gray-300">
              {description}
            </p>
            {children}
          </CardContent>
        </Card>
        {import.meta.env.VITE_VERSION && (
          <p className="mt-4 text-center text-[11px] text-gray-500 dark:text-gray-400">
            <AppVersion className="hover:text-primary-600 dark:hover:text-primary-300" />
          </p>
        )}
      </div>
    </main>
  );
}
