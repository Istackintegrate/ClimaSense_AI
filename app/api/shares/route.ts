import { getContainer } from "../../../src/container";
import { handleCreateShare } from "../../../src/handlers/shares";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = (req: Request) => handleCreateShare(req, getContainer());
