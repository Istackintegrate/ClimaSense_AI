import { getContainer } from "../../../../src/container";
import { handleAdminLogin } from "../../../../src/handlers/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = (req: Request) => handleAdminLogin(req, getContainer());
