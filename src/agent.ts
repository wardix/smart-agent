import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { config } from "./config.ts";
import { allTools, executeTool } from "./tools/index.ts";

const openai = new OpenAI({
  apiKey: config.openaiApiKey,
  baseURL: config.openaiBaseUrl,
});

// ─── Tipe untuk conversation history per user ────────────────────────────────

export interface ConversationStore {
  get(userId: string): ChatCompletionMessageParam[];
  append(userId: string, message: ChatCompletionMessageParam): void;
  clear(userId: string): void;
}

/**
 * In-memory conversation store.
 * Untuk production, ganti dengan Redis atau database.
 */
export function createMemoryStore(maxMessages = 20): ConversationStore {
  const store = new Map<string, ChatCompletionMessageParam[]>();

  return {
    get(userId) {
      return store.get(userId) ?? [];
    },
    append(userId, message) {
      const history = store.get(userId) ?? [];
      history.push(message);
      // Potong history jika terlalu panjang (simpan N pesan terakhir)
      if (history.length > maxMessages) {
        // Selalu simpan pesan genap (user + assistant pairs)
        store.set(userId, history.slice(-maxMessages));
      } else {
        store.set(userId, history);
      }
    },
    clear(userId) {
      store.delete(userId);
    },
  };
}

// ─── Core Agent Loop ─────────────────────────────────────────────────────────

export interface AgentResponse {
  reply: string;
  toolsUsed: string[];
}

/**
 * Jalankan agent loop:
 * 1. Kirim pesan + history ke LLM
 * 2. Jika LLM minta tool call → eksekusi tool → kirim hasil balik ke LLM
 * 3. Ulangi sampai LLM memberi respons teks final
 */
export async function runAgent(
  userMessage: string,
  history: ChatCompletionMessageParam[],
): Promise<AgentResponse> {
  const toolsUsed: string[] = [];

  // Bangun messages array
  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: config.systemPrompt },
    ...history,
    { role: "user", content: userMessage },
  ];

  // Agentic loop — beri LLM kesempatan memanggil tools beberapa kali
  for (let step = 0; step < config.maxToolSteps; step++) {
    const response = await openai.chat.completions.create({
      model: config.chatModel,
      messages,
      tools: allTools,
    });

    const choice = response.choices[0];
    const assistantMessage = choice.message;

    // Tambahkan respons assistant ke messages
    messages.push(assistantMessage);

    // Jika tidak ada tool calls → selesai, kembalikan teks
    if (choice.finish_reason === "stop" || !assistantMessage.tool_calls?.length) {
      return {
        reply: assistantMessage.content ?? "Maaf, saya tidak bisa menjawab saat ini.",
        toolsUsed,
      };
    }

    // Eksekusi setiap tool call secara paralel
    const toolPromises = assistantMessage.tool_calls.map(async (toolCall) => {
      const name = toolCall.function.name;
      const args = JSON.parse(toolCall.function.arguments);
      toolsUsed.push(name);

      const result = await executeTool(name, args);

      return {
        role: "tool" as const,
        tool_call_id: toolCall.id,
        content: JSON.stringify(result),
      };
    });

    const toolResults = await Promise.all(toolPromises);

    // Tambahkan semua tool results ke messages
    for (const toolResult of toolResults) {
      messages.push(toolResult);
    }

    // Loop kembali — LLM akan melihat hasil tool dan memutuskan langkah berikutnya
  }

  // Jika sampai sini, berarti max steps tercapai
  return {
    reply: "Maaf, permintaan ini terlalu kompleks. Silakan coba pertanyaan yang lebih spesifik.",
    toolsUsed,
  };
}

// ─── Interactive CLI mode (untuk testing tanpa Telegram) ─────────────────────

async function interactiveMode() {
  const { pingDb } = await import("./db.ts");
  await pingDb();

  const store = createMemoryStore();
  const userId = "cli-user";

  console.log("\n🤖 Smart Agent — Mode Interaktif");
  console.log("   Ketik pesan untuk mulai chat. Ketik 'exit' untuk keluar.\n");

  const prompt = "Kamu > ";
  process.stdout.write(prompt);

  for await (const line of console) {
    const input = line.trim();
    if (!input) {
      process.stdout.write(prompt);
      continue;
    }
    if (input === "exit" || input === "quit") {
      console.log("👋 Sampai jumpa!");
      break;
    }
    if (input === "/clear") {
      store.clear(userId);
      console.log("🧹 Riwayat percakapan dihapus.\n");
      process.stdout.write(prompt);
      continue;
    }

    try {
      const history = store.get(userId);
      const { reply, toolsUsed } = await runAgent(input, history);

      // Simpan ke history
      store.append(userId, { role: "user", content: input });
      store.append(userId, { role: "assistant", content: reply });

      if (toolsUsed.length > 0) {
        console.log(`  [tools: ${toolsUsed.join(", ")}]`);
      }
      console.log(`\n🤖 ${reply}\n`);
    } catch (err) {
      console.error("❌ Error:", (err as Error).message);
    }

    process.stdout.write(prompt);
  }

  process.exit(0);
}

// Jalankan CLI mode jika file ini dieksekusi langsung
const isMain = import.meta.main ?? process.argv[1]?.endsWith("agent.ts");
if (isMain) {
  interactiveMode();
}
