/**
 * Endpoints do Better Auth (/api/auth/*): login, registo, verificação, recuperação, admin…
 */
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/server/auth/auth";

export const { GET, POST } = toNextJsHandler(auth);
