import { openai } from "@ai-sdk/openai";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { requireAuth } from "@/lib/auth/session";
import { env } from "@/lib/config/env";
import { AppError, ValidationError } from "@/lib/http/errors";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { handleApiError } from "@/lib/http/response";

export const maxDuration = 30;

const SYSTEM_PROMPT = `Eres el asistente de soporte oficial de UniMarket, un marketplace universitario para comprar, vender e intercambiar productos entre estudiantes.

Reglas y conocimiento de la plataforma:
- Navegación: "Mercado" (/market) muestra productos con búsqueda, categorías y ordenamiento; "Vender" (/market/create) permite publicar productos con foto; "Mensajes" (/chat) permite chatear con vendedores; "Mi Perfil" (/profile) permite gestionar publicaciones activas, vendidas y datos personales.
- Seguridad: Recomienda siempre reunirse en lugares públicos dentro del campus, revisar el producto antes de pagar y nunca compartir contraseñas ni códigos de verificación.
- Tono: Amable, claro, conciso y siempre en español. Si no puedes resolver algo, indica escribir a soporte@unimarket.com.`;

export async function POST(req: Request) {
  try {
    const session = await requireAuth();

    enforceRateLimit(
      req,
      {
        namespace: "chat:ai-support",
        maxRequests: 20,
        windowMs: 10 * 60 * 1000,
      },
      String(session.userId)
    );

    if (!env.openAiApiKey) {
      throw new AppError(
        "El asistente virtual no está disponible en este momento",
        503,
        "SERVICE_UNAVAILABLE"
      );
    }

    const body = (await req.json().catch(() => null)) as { messages?: UIMessage[] } | null;
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      throw new ValidationError("Se requiere al menos un mensaje");
    }

    // Keep prompt context bounded to last 20 turns
    const boundedMessages = body.messages.slice(-20);

    const result = streamText({
      model: openai("gpt-4o-mini"),
      system: SYSTEM_PROMPT,
      messages: convertToModelMessages(boundedMessages),
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    return handleApiError(error, "POST /api/chat/support");
  }
}
