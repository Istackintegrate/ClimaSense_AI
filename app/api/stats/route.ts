import { getContainer } from "../../../src/container";
import { handleStats } from "../../../src/handlers/stats";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = (req: Request) => handleStats(req, getContainer());
