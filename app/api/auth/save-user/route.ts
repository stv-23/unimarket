import { parseJsonBody } from "@/lib/http/request";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { created, handleApiError } from "@/lib/http/response";
import { buildSessionCookie } from "@/lib/auth/session";
import { registerSchema } from "@/lib/validation/auth.schema";
import { registerUser } from "@/lib/services/auth.service";

export async function POST(req: Request) {
  try {
    enforceRateLimit(req, {
      namespace: "auth:register",
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
    });

    const body = await parseJsonBody(req, registerSchema);
    const { user, token } = await registerUser({
      name: body.name,
      email: body.email,
      password: body.password,
      university: body.university,
    });

    const res = created({ success: true, user });
    res.headers.set("Set-Cookie", buildSessionCookie(token));
    return res;
  } catch (error) {
    return handleApiError(error, "POST /api/auth/save-user");
  }
}
