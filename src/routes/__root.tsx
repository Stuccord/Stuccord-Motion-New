import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";

import appCss from "../styles.css?url";
import faviconUrl from "../assets/logo-icon.svg";
import faviconPngUrl from "../assets/favicon-64.png";
import appIconUrl from "../assets/logo-icon-512.png";
import { initClientSentry, reportClientError } from "../lib/sentry-browser";
import { ConfirmDialogHost } from "@/components/confirm-dialog";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportClientError(error, { boundary: "root_error_screen", route: window.location.pathname });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        {error != null && (
          <pre className="mt-3 p-3 text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg text-left overflow-auto max-h-40">
            {(error instanceof Error && error.message) || String(error)}
          </pre>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

/**
 * The share picture's full address: link previews (X, Facebook, iMessage)
 * need an absolute URL. On the server it comes from PUBLIC_APP_URL, in the
 * browser from the page's own address; without either, a relative path.
 */
function shareImageUrl(): string {
  const base =
    typeof window !== "undefined"
      ? window.location.origin
      : typeof process !== "undefined"
        ? (process.env.PUBLIC_APP_URL ?? "").trim().replace(/\/+$/, "")
        : "";
  return `${base}/og-image.png`;
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Stuccord Motion — AI video editing for motion-driven creators" },
      {
        name: "description",
        content:
          "Stuccord Motion turns raw footage into cinematic, motion-graphics-heavy edits. Built for editors and creators who ship every week.",
      },
      {
        property: "og:title",
        content: "Stuccord Motion — AI video editing for motion-driven creators",
      },
      {
        property: "og:description",
        content:
          "Automated cinematic edits with motion graphics, sound design, and precise pacing. Render project in minutes, not days.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "twitter:title",
        content: "Stuccord Motion — AI video editing for motion-driven creators",
      },
      {
        name: "twitter:description",
        content:
          "Stuccord Motion Studio automates cinematic, motion-graphics-heavy video edits for content creators.",
      },
      // The picture shown when a link to the site is shared (public/og-image.png)
      { property: "og:image", content: shareImageUrl() },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Stuccord Motion: Upload the take. Get the edit." },
      { name: "twitter:image", content: shareImageUrl() },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: faviconUrl, type: "image/svg+xml" },
      { rel: "icon", href: faviconPngUrl, type: "image/png", sizes: "64x64" },
      { rel: "apple-touch-icon", href: appIconUrl },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Geist:wght@500;600;700;800&family=Space+Grotesk:wght@500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // Error monitoring (on only when VITE_SENTRY_DSN is set).
  useEffect(() => initClientSentry(), []);

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <Toaster />
      <ConfirmDialogHost />
    </QueryClientProvider>
  );
}
