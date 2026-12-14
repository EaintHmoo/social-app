import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,      // Fresh for 30s
      gcTime: 5 * 60 * 1000,  // Keep inactive entries for 5 min
    },
  },
});

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("#root is missing from index.html.");

createRoot(rootElement).render(
  // StrictMode deliberately mounts, unmounts and remounts every component once in DEVELOPMENT
  // only. It is not a bug: it surfaces effects that do not clean up after themselves. Every
  // fetch in this app is aborted on cleanup, which is what keeps that double-run harmless.
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>
);
