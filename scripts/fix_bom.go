package main

import (
	"bytes"
	"log"
	"os"
	"path/filepath"
	"runtime"
)

func main() {
	// Dapatkan absolute path dari script ini
	_, filename, _, ok := runtime.Caller(0)
	var rootDir string
	if ok {
		// fix_bom.go berada di <root>/scripts/fix_bom.go
		// Naik 1 level dari direktori script untuk mencapai root
		rootDir = filepath.Dir(filepath.Dir(filename))
	} else {
		// Fallback ke directory kerja saat ini jika runtime.Caller gagal
		var err error
		rootDir, err = os.Getwd()
		if err != nil {
			log.Fatalf("Failed to get current working directory: %v", err)
		}
	}

	files := []string{"run-local.ps1", "verify-sabda.ps1"}
	bom := []byte{0xEF, 0xBB, 0xBF}

	for _, file := range files {
		filePath := filepath.Join(rootDir, file)
		content, err := os.ReadFile(filePath)
		if err != nil {
			log.Printf("Failed to read %s: %v", file, err)
			continue
		}

		if bytes.HasPrefix(content, bom) {
			log.Printf("File %s already has BOM", file)
			continue
		}

		// Prepend BOM
		newContent := append(bom, content...)
		err = os.WriteFile(filePath, newContent, 0644)
		if err != nil {
			log.Printf("Failed to write %s: %v", file, err)
		} else {
			log.Printf("Successfully added BOM to %s", file)
		}
	}
}

