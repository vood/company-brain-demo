/** Local dev/prod server. Same Hono app the Vercel function serves. `pnpm serve`. */
import { serve } from "@hono/node-server";
import { app } from "../src/interfaces/http.js";

const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, (info) => {
  console.error(`company-brain HTTP listening on http://localhost:${info.port}`);
});
