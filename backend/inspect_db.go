package main

import (
	"database/sql"
	"fmt"
	"log"

	_ "github.com/glebarez/sqlite"
)

func main() {
	db, err := sql.Open("sqlite", "spareparts.db")
	if err != nil {
		log.Fatalf("open db: %v", err)
	}
	defer db.Close()

	// Drop the legacy table
	_, err = db.Exec("DROP TABLE IF EXISTS memo_service_kalibrasis")
	if err != nil {
		log.Fatalf("drop table error: %v", err)
	}
	fmt.Println("✅ Legacy table memo_service_kalibrasis dropped successfully.")

	// Query row counts
	tables := []string{"memo_service_kalibasis", "memo_service_kalibrasi_checklists", "memo_service_kalibrasi_equipments"}
	for _, t := range tables {
		var count int
		err := db.QueryRow(fmt.Sprintf("SELECT COUNT(*) FROM %s", t)).Scan(&count)
		if err != nil {
			fmt.Printf("Table: %s | Error: %v\n", t, err)
		} else {
			fmt.Printf("Table: %s | Rows: %d\n", t, count)
		}
	}
}