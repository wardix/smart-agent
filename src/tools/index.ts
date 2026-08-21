import {
  customerTools,
  cariPelanggan,
  detailPelanggan,
  riwayatPesanan,
} from "./customer.ts";
import { knowledgeTools, cariKnowledgeBase } from "./knowledge.ts";
import type { ChatCompletionTool } from "openai/resources/chat/completions";

// ─── Gabungkan semua tool definitions ────────────────────────────────────────

export const allTools: ChatCompletionTool[] = [
  ...customerTools,
  ...knowledgeTools,
];

// ─── Tool Executor Registry ─────────────────────────────────────────────────

type ToolExecutor = (args: any) => Promise<any>;

const toolExecutors: Record<string, ToolExecutor> = {
  cari_pelanggan: cariPelanggan,
  detail_pelanggan: detailPelanggan,
  riwayat_pesanan: riwayatPesanan,
  cari_knowledge_base: cariKnowledgeBase,
};

/**
 * Eksekusi tool berdasarkan nama dan argumen.
 * Dipanggil dari agent loop saat LLM meminta tool call.
 */
export async function executeTool(
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  const executor = toolExecutors[name];
  if (!executor) {
    return { error: `Tool "${name}" tidak ditemukan` };
  }

  try {
    console.log(`  🔧 Menjalankan tool: ${name}`, JSON.stringify(args));
    const result = await executor(args);
    console.log(`  ✅ Tool selesai: ${name}`);
    return result;
  } catch (err) {
    console.error(`  ❌ Tool error: ${name}`, err);
    return { error: `Gagal menjalankan tool: ${(err as Error).message}` };
  }
}
