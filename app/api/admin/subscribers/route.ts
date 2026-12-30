import { getContainer } from "../../../../src/container";
import { handleAdminSubscribers } from "../../../../src/handlers/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = (req: Request) => handleAdminSubscribers(req, getContainer());
