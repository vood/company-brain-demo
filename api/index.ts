/**
 * Vercel serverless entry. `vercel.json` rewrites every path to this function, and
 * Hono routes on the original URL. Web-standard handlers run on Fluid Compute (Node),
 * so the compiled ontology.json ships in the function bundle and loads on cold start.
 */
import { handle } from "hono/vercel";
import { app } from "../src/interfaces/http.js";

export const config = { runtime: "nodejs" };

export const GET = handle(app);
export const POST = handle(app);
