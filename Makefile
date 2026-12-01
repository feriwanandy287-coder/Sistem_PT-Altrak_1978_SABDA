# =============================================================
# Makefile — SABDA (Sistem Administrasi Banjarmasin Data Application)
# =============================================================
# Penggunaan: make <target>
#
# Target tersedia:
#   make help          → Tampilkan semua target
#   make dev           → Jalankan development mode (Go + Next.js)
#   make build         → Build production binary + frontend
#   make build-go      → Build Go binary saja
#   make build-web     → Build Next.js static export saja
#   make docker-up     → Jalankan via Docker Compose
#   make docker-down   → Stop Docker Compose
#   make docker-build  → Build Docker image
#   make deploy        → Deploy ke server (via deploy.sh)
#   make test          → Jalankan unit tests
#   make clean         → Hapus build artifacts
# =============================================================

.PHONY: help dev build build-go build-web docker-up docker-down docker-build deploy test clean

# Default target
..DEFAULT_GOAL := help

# Warna output
BLUE  := \033[0;34m
GREEN := \033[0;32m
NC    := \033[0m

# Variabel
BINARY_NAME := server
BUILD_DIR   := ./bin
GO_CMD      := ./backend/cmd/server
WEB_DIR     := ./frontend

## help: Tampilkan semua target yang tersedia
help:
	@echo ""
	@echo "$(BLUE)SABDA (Sistem Administrasi Banjarmasin Data Application)$(NC)"
	@echo "=========================================="
	@grep -E '^##' $(MAKEFILE_LIST) | sed -e 's/## //' | column -t -s ':'
	@echo ""

## dev: Jalankan development mode (Go backend + Next.js dev server)
dev:
	@echo "$(BLUE)Starting development servers...$(NC)"
	@start cmd /k "go run $(GO_CMD)"
	@start cmd /k "cd $(WEB_DIR) && npm run dev"
	@echo "$(GREEN)Development servers started!$(NC)"
	@echo "  Backend:  http://localhost:8080"
	@echo "  Frontend: http://localhost:3000"

## run-local: Run combined local environment (frontend dev + backend)
run-local:
	@echo "$(BLUE)Running local orchestrator (PowerShell run-local.ps1)...$(NC)"
	@powershell -NoProfile -ExecutionPolicy Bypass -File run-local.ps1


## build: Build production binary + Next.js static export
build: build-web build-go
	@echo "$(GREEN)Production build complete!$(NC)"
	@echo "  Binary:   $(BUILD_DIR)/$(BINARY_NAME)"
	@echo "  Frontend: $(WEB_DIR)/out/"

## build-go: Compile Go binary untuk Linux (production server)
build-go:
	@echo "$(BLUE)Building Go binary...$(NC)"
	@mkdir -p $(BUILD_DIR)
	CGO_ENABLED=1 GOOS=linux GOARCH=amd64 go build \
		-ldflags="-s -w" \
		-o $(BUILD_DIR)/$(BINARY_NAME) \
		$(GO_CMD)
	@echo "$(GREEN)Go binary built: $(BUILD_DIR)/$(BINARY_NAME)$(NC)"

## build-web: Build Next.js static export
build-web:
	@echo "$(BLUE)Building Next.js frontend...$(NC)"
	cd $(WEB_DIR) && npm ci --omit=dev && NODE_ENV=production npm run build
	@echo "$(GREEN)Frontend built: $(WEB_DIR)/out/$(NC)"

## docker-up: Jalankan semua service via Docker Compose (production)
docker-up:
	@echo "$(BLUE)Starting Docker Compose (production)...$(NC)"
	docker compose up -d
	@echo "$(GREEN)Services started! Cek status: docker compose ps$(NC)"

## docker-down: Stop semua service Docker Compose
docker-down:
	@echo "$(BLUE)Stopping Docker Compose...$(NC)"
	docker compose down
	@echo "$(GREEN)Services stopped.$(NC)"

## docker-build: Build Docker image
docker-build:
	@echo "$(BLUE)Building Docker image...$(NC)"
	docker compose build --no-cache
	@echo "$(GREEN)Docker image built.$(NC)"

## docker-logs: Tampilkan logs dari semua service
docker-logs:
	docker compose logs -f

## deploy: Deploy ke server Linux (jalankan deploy.sh)
deploy:
	@echo "$(BLUE)Deploying to server...$(NC)"
	chmod +x deploy/deploy.sh
	./deploy/deploy.sh

## install-hooks: Install git pre-commit hooks from .githooks
install-hooks:
	@echo "$(BLUE)Installing Git hooks...$(NC)"
	sh scripts/install-git-hooks.sh
	@echo "$(GREEN)Git hooks installed!$(NC)"

## generate-secret: Buat JWT/CSRF secret kuat untuk .env
generate-secret:
	@echo "$(BLUE)Generating secure secret...$(NC)"
	sh scripts/generate-secret.sh
	@echo "$(GREEN)Secret generated! Copy ke .env file.$(NC)"

## test: Jalankan semua unit tests
test:
	@echo "$(BLUE)Running tests...$(NC)"
	go test ./... -v -timeout 60s
	@echo "$(GREEN)Tests completed.$(NC)"

## test-cover: Jalankan tests dengan code coverage report
test-cover:
	go test ./... -coverprofile=coverage.out
	go tool cover -html=coverage.out -o coverage.html
	@echo "$(GREEN)Coverage report: coverage.html$(NC)"

## clean: Hapus semua build artifacts
clean:
	@echo "$(BLUE)Cleaning build artifacts...$(NC)"
	@rm -rf $(BUILD_DIR)
	@rm -rf $(WEB_DIR)/out
	@rm -rf $(WEB_DIR)/.next
	@rm -f coverage.out coverage.html
	@echo "$(GREEN)Cleaned.$(NC)"
