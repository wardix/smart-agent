import { db } from "../db.ts";
import { config } from "../config.ts";

/**
 * Migrasi: buat semua tabel yang dibutuhkan.
 * Jalankan dengan: bun run src/scripts/migrate.ts
 */
async function migrate() {
  console.log("🔄 Menjalankan migrasi database...\n");

  // 1. Enable pgvector extension
  console.log("  → Mengaktifkan extension pgvector...");
  await db`CREATE EXTENSION IF NOT EXISTS vector`;

  // 2. Tabel pelanggan
  console.log("  → Membuat tabel customers...");
  await db`
    CREATE TABLE IF NOT EXISTS customers (
      id              SERIAL PRIMARY KEY,
      name            VARCHAR(255) NOT NULL,
      email           VARCHAR(255) UNIQUE,
      phone           VARCHAR(50),
      address         TEXT,
      membership_tier VARCHAR(50) DEFAULT 'basic',
      total_purchases DECIMAL(12,2) DEFAULT 0,
      joined_at       TIMESTAMP DEFAULT NOW(),
      notes           TEXT
    )
  `;

  // 3. Tabel pesanan
  console.log("  → Membuat tabel orders...");
  await db`
    CREATE TABLE IF NOT EXISTS orders (
      id            SERIAL PRIMARY KEY,
      customer_id   INTEGER REFERENCES customers(id) ON DELETE CASCADE,
      order_number  VARCHAR(50) UNIQUE NOT NULL,
      status        VARCHAR(50) DEFAULT 'pending',
      total_amount  DECIMAL(12,2) NOT NULL,
      items         JSONB DEFAULT '[]',
      created_at    TIMESTAMP DEFAULT NOW(),
      updated_at    TIMESTAMP DEFAULT NOW()
    )
  `;

  // 4. Tabel knowledge base dengan vector column
  console.log("  → Membuat tabel knowledge_articles...");
  const dim = config.embeddingDimensions;
  await db.unsafe(`
    CREATE TABLE IF NOT EXISTS knowledge_articles (
      id         SERIAL PRIMARY KEY,
      title      TEXT NOT NULL,
      content    TEXT NOT NULL,
      category   VARCHAR(100),
      embedding  vector(${dim}),
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);

  // 5. Index untuk vector search
  console.log("  → Membuat index...");
  await db`
    CREATE INDEX IF NOT EXISTS idx_customers_name
    ON customers USING gin (name gin_trgm_ops)
  `.catch(() => {
    // gin_trgm_ops membutuhkan pg_trgm extension, fallback ke btree
    return db`CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email)`;
  });

  await db`
    CREATE INDEX IF NOT EXISTS idx_orders_customer
    ON orders(customer_id)
  `;

  await db`
    CREATE INDEX IF NOT EXISTS idx_orders_number
    ON orders(order_number)
  `;

  console.log("\n✅ Migrasi selesai!");
  process.exit(0);
}

migrate().catch((err) => {
  console.error("❌ Migrasi gagal:", err);
  process.exit(1);
});
