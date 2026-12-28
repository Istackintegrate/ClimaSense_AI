import { getContainer } from "../../../src/container";
import { handleClimate } from "../../../src/handlers/climate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = (req: Request) => handleClimate(req, getContainer());
