package main

import (
    "database/sql"
    "fmt"
    _ "github.com/mattn/go-sqlite3"
    "log"
    "os"
)

func main() {
    path := "spareparts.db"
    if _, err := os.Stat(path); os.IsNotExist(err) {
        log.Fatalf("database file not found: %s", path)
    }

    db, err := sql.Open("sqlite3", path)
    if err != nil {
        log.Fatalf("open db: %v", err)
    }
    defer db.Close()

    row := db.QueryRow(`SELECT id, username, password_hash, is_active FROM users WHERE LOWER(username)=LOWER(?)`, "super_spareparts")
    var id int
    var username, hash string
    var isActive int
    if err := row.Scan(&id, &username, &hash, &isActive); err != nil {
        log.Fatalf("query row: %v", err)
    }

    fmt.Printf("id=%d username=%s is_active=%d password_hash=%s\n", id, username, isActive, hash)
}
