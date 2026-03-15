package main

import (
	"fmt"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/thohoang/binance-square-curator/backend/internal/handler"
	"github.com/thohoang/binance-square-curator/backend/internal/llm"
	"github.com/thohoang/binance-square-curator/backend/internal/middleware"
)

func main() {
	log.SetFlags(log.LstdFlags | log.Lshortfile)
	log.Println("🚀 Binance Square Curator — Backend starting...")

	// ─── Initialize LLM Client ───────────────────────────────────
	llmClient, err := llm.NewClient()
	if err != nil {
		log.Fatalf("❌ Failed to initialize LLM client: %v", err)
	}
	log.Println("✅ LLM client initialized")

	// ─── Setup Routes ────────────────────────────────────────────
	mux := http.NewServeMux()

	// Health check
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		fmt.Fprintf(w, `{"status":"ok","timestamp":"%s"}`, time.Now().UTC().Format(time.RFC3339))
	})

	// Rewrite API
	rewriteHandler := handler.NewRewriteHandler(llmClient)
	mux.Handle("/api/v1/rewrite", rewriteHandler)

	// ─── Start Server ────────────────────────────────────────────
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	server := &http.Server{
		Addr:         ":" + port,
		Handler:      middleware.CORS(mux),
		ReadTimeout:  30 * time.Second,
		WriteTimeout: 60 * time.Second, // LLM calls can be slow
		IdleTimeout:  120 * time.Second,
	}

	log.Printf("🌐 Server listening on http://localhost:%s", port)
	log.Printf("📡 Rewrite endpoint: POST http://localhost:%s/api/v1/rewrite", port)
	log.Printf("💚 Health check:     GET  http://localhost:%s/health", port)

	if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatalf("❌ Server error: %v", err)
	}
}
