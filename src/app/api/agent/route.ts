import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { TOOL_DEFINITIONS, handleTool } from "@/lib/agent/tools";
import { buildSystemPrompt } from "@/lib/agent/system-prompt";
import { prisma } from "@/lib/prisma";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  const { messages, conversationId } = await req.json();

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      function send(data: object) {
        controller.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
      }

      try {
        const conversation = [...messages];
        let continueLoop = true;

        while (continueLoop) {
          const response = await anthropic.messages.create({
            model: "claude-sonnet-4-6",
            max_tokens: 4096,
            system: buildSystemPrompt(),
            tools: TOOL_DEFINITIONS,
            messages: conversation,
          });

          // Collect text and tool uses from the response
          let textBuffer = "";
          const toolUses: Array<{ id: string; name: string; input: Record<string, unknown> }> = [];

          for (const block of response.content) {
            if (block.type === "text") {
              textBuffer = block.text;
              send({ type: "text", content: block.text });
            } else if (block.type === "tool_use") {
              toolUses.push({ id: block.id, name: block.name, input: block.input as Record<string, unknown> });
              send({ type: "tool_call", name: block.name, input: block.input });
            }
          }

          conversation.push({ role: "assistant", content: response.content });

          if (response.stop_reason === "tool_use" && toolUses.length > 0) {
            const toolResults = [];
            for (const tool of toolUses) {
              try {
                const result = await handleTool(tool.name, tool.input);
                send({ type: "tool_result", name: tool.name, result });
                toolResults.push({
                  type: "tool_result" as const,
                  tool_use_id: tool.id,
                  content: JSON.stringify(result),
                });
              } catch (err) {
                const errorMsg = err instanceof Error ? err.message : String(err);
                send({ type: "tool_error", name: tool.name, error: errorMsg });
                toolResults.push({
                  type: "tool_result" as const,
                  tool_use_id: tool.id,
                  content: `Error: ${errorMsg}`,
                  is_error: true,
                });
              }
            }
            conversation.push({ role: "user", content: toolResults });
          } else {
            continueLoop = false;
          }
        }

        // Persist conversation
        if (conversationId) {
          await prisma.agentConversation.update({
            where: { id: conversationId },
            data: { messages: JSON.stringify(messages) },
          }).catch(() => {}); // ignore if not found
        }

        send({ type: "done" });
      } catch (err) {
        let msg = "Error desconocido";
        if (err instanceof Error) {
          // Parse Anthropic API errors for cleaner messages
          if (err.message.includes("credit balance is too low")) {
            msg = "Sin créditos en la API de Anthropic. Ve a console.anthropic.com → Plans & Billing para añadir créditos.";
          } else if (err.message.includes("invalid_api_key") || err.message.includes("authentication")) {
            msg = "API Key de Anthropic inválida. Revisa tu ANTHROPIC_API_KEY en .env.local";
          } else if (err.message.includes("rate_limit")) {
            msg = "Demasiadas peticiones. Espera unos segundos e inténtalo de nuevo.";
          } else {
            msg = err.message;
          }
        }
        send({ type: "error", message: msg });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache" },
  });
}

// Conversation management
export async function GET() {
  const conversations = await prisma.agentConversation.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, createdAt: true, updatedAt: true },
  });
  return Response.json(conversations);
}
