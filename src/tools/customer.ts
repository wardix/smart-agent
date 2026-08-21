import { db } from "../db.ts";
import type { ChatCompletionTool } from "openai/resources/chat/completions";

// ─── Tool Definitions (OpenAI function calling format) ───────────────────────

export const customerTools: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "cari_pelanggan",
      description:
        "Cari data pelanggan berdasarkan nama, email, atau nomor telepon. " +
        "Gunakan tool ini saat user bertanya tentang pelanggan tertentu.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Kata kunci pencarian (nama, email, atau nomor telepon)",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "detail_pelanggan",
      description:
        "Ambil detail lengkap pelanggan berdasarkan ID pelanggan. " +
        "Gunakan setelah menemukan pelanggan via cari_pelanggan.",
      parameters: {
        type: "object",
        properties: {
          customer_id: {
            type: "number",
            description: "ID pelanggan",
          },
        },
        required: ["customer_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "riwayat_pesanan",
      description:
        "Ambil riwayat pesanan/order pelanggan berdasarkan ID pelanggan. " +
        "Gunakan saat user bertanya tentang pesanan atau status order.",
      parameters: {
        type: "object",
        properties: {
          customer_id: {
            type: "number",
            description: "ID pelanggan",
          },
          limit: {
            type: "number",
            description: "Jumlah pesanan terakhir yang ditampilkan (default: 5)",
          },
        },
        required: ["customer_id"],
      },
    },
  },
];

// ─── Tool Executors ──────────────────────────────────────────────────────────

export async function cariPelanggan(args: { query: string }) {
  const q = `%${args.query}%`;
  const rows = await db`
    SELECT id, name, email, phone, membership_tier
    FROM customers
    WHERE name    ILIKE ${q}
       OR email   ILIKE ${q}
       OR phone   ILIKE ${q}
    LIMIT 10
  `;

  if (rows.length === 0) {
    return { found: false, message: `Tidak ditemukan pelanggan dengan kata kunci "${args.query}"` };
  }
  return { found: true, count: rows.length, customers: rows };
}

export async function detailPelanggan(args: { customer_id: number }) {
  const [customer] = await db`
    SELECT id, name, email, phone, address,
           membership_tier, total_purchases,
           joined_at, notes
    FROM customers
    WHERE id = ${args.customer_id}
  `;

  if (!customer) {
    return { found: false, message: `Pelanggan dengan ID ${args.customer_id} tidak ditemukan` };
  }

  // Hitung jumlah pesanan
  const [stats] = await db`
    SELECT COUNT(*)::int AS total_orders,
           COALESCE(SUM(total_amount), 0) AS total_spent
    FROM orders
    WHERE customer_id = ${args.customer_id}
  `;

  return { found: true, customer, stats };
}

export async function riwayatPesanan(args: { customer_id: number; limit?: number }) {
  const limit = args.limit ?? 5;
  const orders = await db`
    SELECT id, order_number, status, total_amount, items, created_at
    FROM orders
    WHERE customer_id = ${args.customer_id}
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;

  if (orders.length === 0) {
    return { found: false, message: "Pelanggan ini belum memiliki pesanan." };
  }
  return { found: true, count: orders.length, orders };
}
