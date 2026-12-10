import { getContainer } from "../../../src/container";
import { handleSubscribe, handleSubscriptionStatus } from "../../../src/handlers/subscriptions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = (req: Request) => handleSubscriptionStatus(req, getContainer());
export const POST = (req: Request) => handleSubscribe(req, getContainer());
