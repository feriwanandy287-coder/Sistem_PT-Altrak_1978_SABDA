package main

import (
	"log"
	"system-sabda/internal/config"
)

func main() {
	// Koneksi ke Database menggunakan config yang ada
	cfg, err := config.LoadConfig()
	if err != nil {
		log.Fatalf("❌ Gagal memuat konfigurasi: %v", err)
	}
	db := config.InitDB(cfg)

	log.Println("🚀 Memulai proses Database Migration (Indonesian to English)...")
	if err := ApplyIndexesSQL(db, cfg); err != nil {
		log.Fatalf("❌ Gagal menerapkan index migration: %v", err)
	}

	log.Println("🎉 Database Migration (Translasi ke Inggris) Selesai!")
}
