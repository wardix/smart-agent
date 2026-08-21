# Smart Agent — Telegram CS Bot

Telegram bot yang bisa menjawab pertanyaan pelanggan secara otomatis menggunakan
LLM (OpenAI-compatible) dengan akses ke **data pelanggan** dan **knowledge base**.

## Arsitektur

```
Telegram User
     │
     ▼
┌──────────┐     ┌──────────────┐
│ Telegraf  │────▶│  Agent Core  │◀───▶ OpenAI-compatible LLM
│ (bot.ts)  │     │  (agent.ts)  │      (GPT / Ollama / Groq / dll)
└──────────┘     └──────┬───────┘
                        │
              ┌─────────┴──────────┐
              ▼                    ▼
     ┌────────────────┐  ┌─────────────────┐
     │  Customer Tool │  │ Knowledge Base  │
     │  (Bun.sql)     │  │ Tool (pgvector) │
     └───────┬────────┘  └────────┬────────┘
             │                    │
             └────────┬───────────┘
                      ▼
              ┌──────────────┐
              │  PostgreSQL  │
              └──────────────┘
```

## Stack

| Komponen       | Teknologi                    |
|----------------|------------------------------|
| Runtime        | Bun                          |
| Bahasa         | TypeScript                   |
| Database       | PostgreSQL + pgvector        |
| SQL Client     | Bun.sql (built-in)           |
| LLM            | OpenAI-compatible API        |
| Bot Framework  | Telegraf                     |
| Embedding      | OpenAI text-embedding-3-small|

## Prasyarat

1. **Bun** ≥ 1.2 — https://bun.sh
2. **PostgreSQL** ≥ 15 dengan **pgvector** extension
3. **API Key** — OpenAI atau provider OpenAI-compatible
4. **Telegram Bot Token** — dari [@BotFather](https://t.me/BotFather)

### Install pgvector di PostgreSQL

```bash
# Ubuntu/Debian
sudo apt install postgresql-17-pgvector

# macOS (Homebrew)
brew install pgvector

# Docker
docker run -e POSTGRES_PASSWORD=secret -p 5432:5432 pgvector/pgvector:pg17
```

## Setup

```bash
# 1. Clone & install dependencies
cd smart-agent
bun install

# 2. Setup environment
cp .env.example .env
# Edit .env dengan API key dan database URL kamu

# 3. Buat database
createdb smart_agent

# 4. Migrasi & seed data
bun run setup
# Atau satu per satu:
#   bun run migrate
#   bun run seed
```

## Menjalankan

```bash
# Mode Telegram Bot
bun run dev

# Mode CLI (untuk testing tanpa Telegram)
bun run chat
```

## Tools yang Tersedia

Agent secara otomatis memutuskan tool mana yang dipanggil berdasarkan pertanyaan user:

| Tool                   | Fungsi                                         |
|------------------------|-------------------------------------------------|
| `cari_pelanggan`       | Cari pelanggan berdasarkan nama/email/telepon   |
| `detail_pelanggan`     | Detail lengkap pelanggan + statistik pembelian  |
| `riwayat_pesanan`      | Riwayat pesanan pelanggan                       |
| `cari_knowledge_base`  | Cari info di knowledge base (semantic search)   |

## Contoh Percakapan

```
User: Cari pelanggan bernama Budi
Bot:  [memanggil tool: cari_pelanggan]
      Saya menemukan pelanggan:
      - Budi Santoso (budi@email.com) — Member Gold

User: Lihat pesanan terakhirnya
Bot:  [memanggil tool: riwayat_pesanan]
      Pesanan Budi Santoso:
      1. ORD-2024-015 — Rp 850.000 (Dikirim)
      2. ORD-2024-001 — Rp 1.250.000 (Terkirim)

User: Bagaimana kebijakan retur?
Bot:  [memanggil tool: cari_knowledge_base]
      Pelanggan dapat mengembalikan barang dalam waktu 14 hari...
```

## Struktur File

```
smart-agent/
├── package.json
├── tsconfig.json
├── .env.example
└── src/
    ├── config.ts              # Konfigurasi environment
    ├── db.ts                  # Koneksi database (Bun.sql)
    ├── embeddings.ts          # Utilitas embedding (OpenAI API)
    ├── agent.ts               # Core agent loop + CLI mode
    ├── bot.ts                 # Telegram bot entry point
    ├── tools/
    │   ├── index.ts           # Registry & executor semua tools
    │   ├── customer.ts        # Tools akses data pelanggan
    │   └── knowledge.ts       # Tool knowledge base (RAG)
    └── scripts/
        ├── migrate.ts         # Buat tabel database
        └── seed.ts            # Isi data contoh
```

## Menggunakan Provider Lain (Bukan OpenAI)

Edit `.env` untuk mengganti provider:

```bash
# Ollama (lokal, gratis)
OPENAI_BASE_URL=http://localhost:11434/v1
OPENAI_API_KEY=ollama
CHAT_MODEL=llama3
EMBEDDING_MODEL=nomic-embed-text
EMBEDDING_DIMENSIONS=768

# Groq (cepat)
OPENAI_BASE_URL=https://api.groq.com/openai/v1
OPENAI_API_KEY=gsk_your-key
CHAT_MODEL=llama-3.1-70b-versatile

# Together AI
OPENAI_BASE_URL=https://api.together.xyz/v1
OPENAI_API_KEY=your-key
CHAT_MODEL=meta-llama/Llama-3-70b-chat-hf
```

## Menambahkan Tool Baru

1. Buat file baru di `src/tools/`, contoh `src/tools/promo.ts`
2. Definisikan tool spec (format OpenAI function calling) + executor function
3. Daftarkan di `src/tools/index.ts`

Contoh:

```typescript
// src/tools/promo.ts
export const promoTools = [{
  type: "function" as const,
  function: {
    name: "cek_promo",
    description: "Cek promo yang sedang berlaku",
    parameters: { type: "object", properties: {}, required: [] },
  },
}];

export async function cekPromo() {
  const promos = await db`SELECT * FROM promos WHERE active = true`;
  return { promos };
}
```
