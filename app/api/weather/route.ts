import { getContainer } from "../../../src/container";
import { handleWeather } from "../../../src/handlers/weather";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(req: Request): Promise<Response> {
  return handleWeather(req, getContainer());
}
