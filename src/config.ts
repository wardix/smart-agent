// Konfigurasi dari environment variables
// Bun auto-load .env file, tidak perlu dotenv

export const config = {
  // LLM
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  openaiBaseUrl: process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1",
  chatModel: process.env.CHAT_MODEL ?? "gpt-4o-mini",
  embeddingModel: process.env.EMBEDDING_MODEL ?? "text-embedding-3-small",
  embeddingDimensions: parseInt(process.env.EMBEDDING_DIMENSIONS ?? "1536"),

  // Telegram
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN ?? "",

  // Agent
  systemPrompt:
    process.env.SYSTEM_PROMPT ??
    "Kamu adalah customer service agent yang ramah. Gunakan tools untuk membantu pelanggan.",
  maxToolSteps: parseInt(process.env.MAX_TOOL_STEPS ?? "5"),
};
