import { Telegraf } from "telegraf";
import { message } from "telegraf/filters";
import { config } from "./config.ts";
import { pingDb } from "./db.ts";
import { runAgent, createMemoryStore } from "./agent.ts";

// ─── Setup ───────────────────────────────────────────────────────────────────

const bot = new Telegraf(config.telegramBotToken);
const store = createMemoryStore();

// ─── Command Handlers ────────────────────────────────────────────────────────

bot.command("start", (ctx) => {
  ctx.reply(
    "👋 Halo! Saya adalah CS Agent.\n\n" +
      "Saya bisa membantu:\n" +
      "• Mencari data pelanggan\n" +
      "• Mengecek status pesanan\n" +
      "• Menjawab pertanyaan dari knowledge base\n\n" +
      "Silakan ketik pertanyaan kamu!",
  );
});

bot.command("clear", (ctx) => {
  const userId = ctx.from.id.toString();
  store.clear(userId);
  ctx.reply("🧹 Riwayat percakapan dihapus. Mulai dari awal!");
});

bot.command("help", (ctx) => {
  ctx.reply(
    "📖 *Perintah yang tersedia:*\n\n" +
      "/start — Mulai percakapan\n" +
      "/clear — Hapus riwayat percakapan\n" +
      "/help  — Tampilkan bantuan\n\n" +
      "*Contoh pertanyaan:*\n" +
      '• "Cari pelanggan dengan nama Budi"\n' +
      '• "Apa status pesanan ORD-001?"\n' +
      '• "Bagaimana kebijakan retur?"\n' +
      '• "Metode pembayaran apa saja yang tersedia?"',
    { parse_mode: "Markdown" },
  );
});

// ─── Message Handler ─────────────────────────────────────────────────────────

bot.on(message("text"), async (ctx) => {
  const userId = ctx.from.id.toString();
  const userMessage = ctx.message.text;

  // Tampilkan "typing..." indicator
  await ctx.sendChatAction("typing");

  try {
    const history = store.get(userId);
    const { reply, toolsUsed } = await runAgent(userMessage, history);

    // Simpan ke history
    store.append(userId, { role: "user", content: userMessage });
    store.append(userId, { role: "assistant", content: reply });

    // Kirim balasan (pecah jika terlalu panjang untuk Telegram)
    const maxLen = 4096;
    if (reply.length <= maxLen) {
      await ctx.reply(reply);
    } else {
      // Pecah pesan menjadi beberapa bagian
      for (let i = 0; i < reply.length; i += maxLen) {
        await ctx.reply(reply.slice(i, i + maxLen));
      }
    }

    if (toolsUsed.length > 0) {
      console.log(
        `[${userId}] tools: ${toolsUsed.join(", ")} | msg: ${userMessage.slice(0, 50)}`,
      );
    }
  } catch (err) {
    console.error(`[${userId}] Error:`, err);
    await ctx.reply("❌ Maaf, terjadi kesalahan. Silakan coba lagi.");
  }
});

// ─── Start Bot ───────────────────────────────────────────────────────────────

async function main() {
  await pingDb();

  bot.launch();
  console.log("🤖 Telegram bot berjalan! Tekan Ctrl+C untuk berhenti.");

  // Graceful shutdown
  process.on("SIGINT", () => bot.stop("SIGINT"));
  process.on("SIGTERM", () => bot.stop("SIGTERM"));
}

main();
