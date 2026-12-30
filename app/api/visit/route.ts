import { getContainer } from "../../../src/container";
import { handleVisit } from "../../../src/handlers/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = (req: Request) => handleVisit(req, getContainer());
