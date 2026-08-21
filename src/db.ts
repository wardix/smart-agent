import { SQL } from "bun";

// Bun.sql membaca DATABASE_URL otomatis dari environment
export const db = new SQL();

// Pastikan koneksi berjalan
export async function pingDb(): Promise<void> {
  const [row] = await db`SELECT 1 AS ok`;
  if (row.ok !== 1) throw new Error("Database connection failed");
  console.log("✅ Database connected");
}
