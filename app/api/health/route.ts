import { handleHealth } from "../../../src/handlers/health";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(req: Request): Response {
  return handleHealth(req);
}
