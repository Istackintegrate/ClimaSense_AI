import { getContainer } from "../../../../src/container";
import { handleGetShare, handleStopShare } from "../../../../src/handlers/shares";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ code: string }> };

export const GET = async (req: Request, ctx: Ctx) => handleGetShare(req, getContainer(), (await ctx.params).code);
export const DELETE = async (req: Request, ctx: Ctx) => handleStopShare(req, getContainer(), (await ctx.params).code);
