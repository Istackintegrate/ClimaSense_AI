import { getContainer } from "../../../src/container";
import { handleMcp } from "../../../src/handlers/mcp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handle = (req: Request): Promise<Response> => handleMcp(req, getContainer());

export const POST = handle;
// Any other method gets the same clear 405 (with Allow: POST) from the handler.
export const GET = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
