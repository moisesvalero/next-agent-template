"use client";

import "./globals.css";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground flex min-h-screen items-center justify-center px-6 py-16 font-sans antialiased">
        <main className="w-full max-w-md">
          <div
            role="alert"
            className="border-border bg-card rounded-xl border p-8 text-center shadow-xs"
          >
            <p className="text-destructive font-mono text-sm font-semibold">
              500
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">
              Application Error
            </h1>
            <p className="text-muted-foreground mt-2 text-sm leading-6">
              A critical error occurred while rendering the application.
            </p>
            <button
              type="button"
              onClick={reset}
              className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring focus-visible:ring-offset-background mt-6 inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Reload
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
