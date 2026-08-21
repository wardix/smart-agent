import { db } from "../db.ts";
import { config } from "../config.ts";
import { getEmbedding } from "../embeddings.ts";
import type { ChatCompletionTool } from "openai/resources/chat/completions";

// ─── Tool Definition ─────────────────────────────────────────────────────────

export const knowledgeTools: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "cari_knowledge_base",
      description:
        "Cari informasi dari knowledge base perusahaan (FAQ, kebijakan, prosedur, info produk). " +
        "Gunakan tool ini saat user bertanya tentang kebijakan, cara melakukan sesuatu, " +
        "atau informasi umum tentang perusahaan/produk.",
      parameters: {
        type: "object",
        properties: {
          pertanyaan: {
            type: "string",
            description: "Pertanyaan atau topik yang ingin dicari",
          },
          kategori: {
            type: "string",
            description: "Filter kategori (opsional): pengiriman, pembayaran, akun, produk, retur",
          },
        },
        required: ["pertanyaan"],
      },
    },
  },
];

// ─── Tool Executor ───────────────────────────────────────────────────────────

export async function cariKnowledgeBase(args: {
  pertanyaan: string;
  kategori?: string;
}) {
  const topK = 3;

  // 1. Generate embedding untuk pertanyaan user
  const queryEmbedding = await getEmbedding(args.pertanyaan);
  const embeddingStr = `[${queryEmbedding.join(",")}]`;

  // 2. Vector similarity search menggunakan pgvector (cosine distance)
  let results;
  if (args.kategori) {
    results = await db`
      SELECT id, title, content, category,
             1 - (embedding <=> ${embeddingStr}::vector) AS similarity
      FROM knowledge_articles
      WHERE category = ${args.kategori}
      ORDER BY embedding <=> ${embeddingStr}::vector
      LIMIT ${topK}
    `;
  } else {
    results = await db`
      SELECT id, title, content, category,
             1 - (embedding <=> ${embeddingStr}::vector) AS similarity
      FROM knowledge_articles
      ORDER BY embedding <=> ${embeddingStr}::vector
      LIMIT ${topK}
    `;
  }

  if (results.length === 0) {
    return {
      found: false,
      message: "Tidak ditemukan informasi yang relevan di knowledge base.",
    };
  }

  return {
    found: true,
    count: results.length,
    articles: results.map((r: any) => ({
      title: r.title,
      content: r.content,
      category: r.category,
      relevance: `${(r.similarity * 100).toFixed(1)}%`,
    })),
  };
}
