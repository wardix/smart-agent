import { db } from "../db.ts";
import { getEmbeddings } from "../embeddings.ts";

/**
 * Seed: isi data contoh pelanggan, pesanan, dan knowledge base.
 * Jalankan dengan: bun run src/scripts/seed.ts
 */
async function seed() {
  console.log("🌱 Mengisi data contoh...\n");

  // ═══════════════════════════════════════════════════════════════════════════
  // PELANGGAN
  // ═══════════════════════════════════════════════════════════════════════════

  console.log("  → Mengisi data pelanggan...");

  const customers = [
    {
      name: "Budi Santoso",
      email: "budi@email.com",
      phone: "081234567890",
      address: "Jl. Merdeka No. 10, Jakarta",
      membership_tier: "gold",
      total_purchases: 5500000,
      notes: "Pelanggan setia sejak 2022",
    },
    {
      name: "Siti Rahayu",
      email: "siti.rahayu@email.com",
      phone: "082345678901",
      address: "Jl. Sudirman No. 25, Bandung",
      membership_tier: "platinum",
      total_purchases: 15200000,
      notes: "VIP customer, suka produk premium",
    },
    {
      name: "Ahmad Wijaya",
      email: "ahmad.w@email.com",
      phone: "083456789012",
      address: "Jl. Diponegoro No. 5, Surabaya",
      membership_tier: "silver",
      total_purchases: 2300000,
      notes: null,
    },
    {
      name: "Dewi Lestari",
      email: "dewi.l@email.com",
      phone: "084567890123",
      address: "Jl. Gatot Subroto No. 15, Yogyakarta",
      membership_tier: "basic",
      total_purchases: 750000,
      notes: "Pelanggan baru",
    },
    {
      name: "Rudi Hermawan",
      email: "rudi.h@email.com",
      phone: "085678901234",
      address: "Jl. Ahmad Yani No. 30, Semarang",
      membership_tier: "gold",
      total_purchases: 8900000,
      notes: "Sering beli untuk kantor",
    },
  ];

  for (const c of customers) {
    await db`
      INSERT INTO customers (name, email, phone, address, membership_tier, total_purchases, notes)
      VALUES (${c.name}, ${c.email}, ${c.phone}, ${c.address}, ${c.membership_tier}, ${c.total_purchases}, ${c.notes})
      ON CONFLICT (email) DO NOTHING
    `;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PESANAN
  // ═══════════════════════════════════════════════════════════════════════════

  console.log("  → Mengisi data pesanan...");

  const orders = [
    {
      customer_id: 1,
      order_number: "ORD-2024-001",
      status: "delivered",
      total_amount: 1250000,
      items: JSON.stringify([
        { name: "Sepatu Running Nike", qty: 1, price: 1250000 },
      ]),
    },
    {
      customer_id: 1,
      order_number: "ORD-2024-015",
      status: "shipped",
      total_amount: 850000,
      items: JSON.stringify([
        { name: "Kaos Polo", qty: 2, price: 300000 },
        { name: "Celana Jeans", qty: 1, price: 250000 },
      ]),
    },
    {
      customer_id: 2,
      order_number: "ORD-2024-008",
      status: "delivered",
      total_amount: 3500000,
      items: JSON.stringify([
        { name: "Tas Kulit Premium", qty: 1, price: 3500000 },
      ]),
    },
    {
      customer_id: 2,
      order_number: "ORD-2024-022",
      status: "processing",
      total_amount: 2100000,
      items: JSON.stringify([
        { name: "Jam Tangan Casual", qty: 1, price: 2100000 },
      ]),
    },
    {
      customer_id: 3,
      order_number: "ORD-2024-012",
      status: "delivered",
      total_amount: 450000,
      items: JSON.stringify([
        { name: "Kemeja Formal", qty: 1, price: 450000 },
      ]),
    },
    {
      customer_id: 3,
      order_number: "ORD-2024-025",
      status: "cancelled",
      total_amount: 600000,
      items: JSON.stringify([
        { name: "Jaket Denim", qty: 1, price: 600000 },
      ]),
    },
    {
      customer_id: 5,
      order_number: "ORD-2024-018",
      status: "shipped",
      total_amount: 4200000,
      items: JSON.stringify([
        { name: "Sepatu Formal", qty: 5, price: 840000 },
      ]),
    },
  ];

  for (const o of orders) {
    await db`
      INSERT INTO orders (customer_id, order_number, status, total_amount, items)
      VALUES (${o.customer_id}, ${o.order_number}, ${o.status}, ${o.total_amount}, ${o.items}::jsonb)
      ON CONFLICT (order_number) DO NOTHING
    `;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // KNOWLEDGE BASE
  // ═══════════════════════════════════════════════════════════════════════════

  console.log("  → Mengisi knowledge base...");

  const articles = [
    {
      title: "Kebijakan Pengembalian Barang (Retur)",
      category: "retur",
      content:
        "Pelanggan dapat mengembalikan barang dalam waktu 14 hari setelah barang diterima. " +
        "Syarat retur: barang belum dipakai, tag masih terpasang, dan kemasan asli masih ada. " +
        "Proses refund memakan waktu 3-5 hari kerja setelah barang retur diterima dan diverifikasi. " +
        "Untuk memulai retur, hubungi CS atau kunjungi halaman 'Pesanan Saya' dan klik 'Ajukan Retur'. " +
        "Ongkos kirim retur ditanggung pembeli kecuali jika barang cacat atau salah kirim.",
    },
    {
      title: "Metode Pembayaran yang Tersedia",
      category: "pembayaran",
      content:
        "Kami menerima berbagai metode pembayaran: " +
        "1) Transfer Bank: BCA, Mandiri, BNI, BRI — konfirmasi otomatis dalam 5 menit. " +
        "2) E-Wallet: GoPay, OVO, DANA, ShopeePay. " +
        "3) Kartu Kredit/Debit: Visa, Mastercard — bisa cicilan 3/6/12 bulan untuk pembelian di atas Rp 1.000.000. " +
        "4) COD (Cash on Delivery): tersedia untuk area Jabodetabek, Bandung, Surabaya, dan Yogyakarta. " +
        "5) Virtual Account: tersedia untuk semua bank besar.",
    },
    {
      title: "Estimasi Waktu Pengiriman",
      category: "pengiriman",
      content:
        "Estimasi waktu pengiriman tergantung metode yang dipilih: " +
        "1) Same Day: pesan sebelum jam 12 siang, sampai hari yang sama (khusus Jabodetabek). " +
        "2) Next Day: 1 hari kerja, tersedia untuk kota-kota besar di Jawa. " +
        "3) Reguler: 2-4 hari kerja untuk Jawa, 5-7 hari kerja untuk luar Jawa. " +
        "4) Ekonomi: 5-10 hari kerja, ongkir termurah. " +
        "Gratis ongkir untuk pembelian di atas Rp 500.000 dengan metode Reguler.",
    },
    {
      title: "Program Membership & Keuntungan",
      category: "akun",
      content:
        "Program membership TokoBagus memiliki 4 tier: " +
        "1) Basic: semua pelanggan baru, dapatkan newsletter dan promo reguler. " +
        "2) Silver: total belanja Rp 2.000.000+, diskon 5% untuk semua produk. " +
        "3) Gold: total belanja Rp 5.000.000+, diskon 10%, gratis ongkir 2x/bulan, akses flash sale eksklusif. " +
        "4) Platinum: total belanja Rp 10.000.000+, diskon 15%, gratis ongkir unlimited, personal shopper, undangan event VIP. " +
        "Tier dievaluasi setiap 6 bulan berdasarkan total pembelian.",
    },
    {
      title: "Cara Melacak Pesanan",
      category: "pengiriman",
      content:
        "Untuk melacak pesanan: " +
        "1) Login ke akun TokoBagus dan buka halaman 'Pesanan Saya'. " +
        "2) Klik nomor pesanan untuk melihat detail dan status terkini. " +
        "3) Setelah pesanan dikirim, nomor resi akan otomatis muncul dan bisa dilacak real-time. " +
        "4) Notifikasi update status dikirim via email dan push notification. " +
        "Status pesanan: Menunggu Pembayaran → Diproses → Dikirim → Dalam Pengiriman → Terkirim.",
    },
    {
      title: "Kebijakan Garansi Produk",
      category: "produk",
      content:
        "Semua produk yang dijual di TokoBagus memiliki garansi: " +
        "1) Produk Elektronik: garansi resmi 1 tahun dari produsen. " +
        "2) Produk Fashion: garansi kualitas 30 hari (cacat jahitan, warna luntur, dll). " +
        "3) Produk Sepatu: garansi 60 hari untuk cacat produksi (sol lepas, jahitan terbuka). " +
        "Untuk klaim garansi, kirimkan foto bukti kerusakan melalui halaman 'Bantuan' atau hubungi CS. " +
        "Garansi tidak berlaku untuk kerusakan akibat pemakaian normal atau kesalahan pengguna.",
    },
    {
      title: "Jam Operasional Customer Service",
      category: "akun",
      content:
        "Customer Service TokoBagus tersedia di berbagai channel: " +
        "1) Live Chat: 24/7 (bot) dan 08:00 - 22:00 WIB (agen manusia). " +
        "2) Telepon: 021-1234-5678, Senin-Jumat 09:00 - 17:00 WIB. " +
        "3) Email: cs@tokobagus.com, respons dalam 1x24 jam. " +
        "4) WhatsApp: 0812-0000-1234, Senin-Sabtu 08:00 - 20:00 WIB. " +
        "5) Media Sosial: Instagram @tokobagus, Twitter @tokobagus_id.",
    },
  ];

  // Generate embeddings untuk semua artikel sekaligus (batch)
  console.log("  → Generating embeddings (ini mungkin butuh beberapa detik)...");
  const texts = articles.map((a) => `${a.title}\n\n${a.content}`);
  const embeddings = await getEmbeddings(texts);

  for (let i = 0; i < articles.length; i++) {
    const a = articles[i];
    const embeddingStr = `[${embeddings[i].join(",")}]`;

    await db.unsafe(
      `INSERT INTO knowledge_articles (title, content, category, embedding)
       VALUES ($1, $2, $3, $4::vector)
       ON CONFLICT DO NOTHING`,
      [a.title, a.content, a.category, embeddingStr],
    );
  }

  console.log("\n✅ Seed selesai!");
  console.log(`   • ${customers.length} pelanggan`);
  console.log(`   • ${orders.length} pesanan`);
  console.log(`   • ${articles.length} artikel knowledge base`);

  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed gagal:", err);
  process.exit(1);
});
