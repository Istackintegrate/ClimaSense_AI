import { getContainer } from "../../../../src/container";
import { handleMorningRun } from "../../../../src/handlers/subscriptions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Sending a few hundred emails can take a while.
export const maxDuration = 60;

export const GET = (req: Request) => handleMorningRun(req, getContainer());
