import { getContainer } from "../../../../src/container";
import { handleUnsubscribe } from "../../../../src/handlers/subscriptions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = (req: Request) => handleUnsubscribe(req, getContainer());
export const POST = (req: Request) => handleUnsubscribe(req, getContainer());
