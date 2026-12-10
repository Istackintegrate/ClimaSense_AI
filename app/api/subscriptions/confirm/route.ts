import { getContainer } from "../../../../src/container";
import { handleConfirm } from "../../../../src/handlers/subscriptions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = (req: Request) => handleConfirm(req, getContainer());
