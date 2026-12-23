import { createFileRoute } from "@tanstack/react-router";
import { API_BASE_URL } from "@/lib/api";

// Proxies streaming chat requests to the Express/MongoDB backend so same-origin callers keep working.
export const Route = createFileRoute("/api/public/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.text();
        const upstream = await fetch(`${API_BASE_URL}/public/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
        });
        return new Response(upstream.body, {
          status: upstream.status,
          headers: {
            "content-type": upstream.headers.get("content-type") ?? "text/plain; charset=utf-8",
            "cache-control": "no-store",
          },
        });
      },
    },
  },
});
