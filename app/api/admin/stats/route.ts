import { getContainer } from "../../../../src/container";
import { handleAdminStats } from "../../../../src/handlers/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = (req: Request) => handleAdminStats(req, getContainer());
