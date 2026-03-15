package handler

import (
	"encoding/json"
	"log"
	"net/http"

	"github.com/thohoang/binance-square-curator/backend/internal/llm"
	"github.com/thohoang/binance-square-curator/backend/internal/model"
)

// RewriteHandler handles POST /api/v1/rewrite requests.
type RewriteHandler struct {
	llmClient *llm.Client
}

// NewRewriteHandler creates a new handler with the given LLM client.
func NewRewriteHandler(client *llm.Client) *RewriteHandler {
	return &RewriteHandler{llmClient: client}
}

// ServeHTTP processes the rewrite request.
func (h *RewriteHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "Only POST method is allowed")
		return
	}

	// Parse request body
	var req model.RewriteRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "Invalid JSON body: "+err.Error())
		return
	}
	defer r.Body.Close()

	// Validate
	if req.Text == "" {
		writeError(w, http.StatusBadRequest, "Field 'text' is required")
		return
	}

	if len(req.Text) < 20 {
		writeError(w, http.StatusBadRequest, "Text is too short (minimum 20 characters)")
		return
	}

	log.Printf("[Rewrite] Processing request | tone=%s | text_len=%d", req.Tone, len(req.Text))

	// Call LLM for rewriting
	result, err := h.llmClient.Rewrite(r.Context(), req.Text, req.Tone)
	if err != nil {
		log.Printf("[Rewrite] LLM error: %v", err)
		writeError(w, http.StatusInternalServerError, "LLM processing failed: "+err.Error())
		return
	}

	log.Printf("[Rewrite] Success | coin=%s | tags=%v | body_len=%d",
		result.Coin, result.Tags, len(result.Body))

	// Return structured response
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(result)
}

// writeError sends a JSON error response.
func writeError(w http.ResponseWriter, status int, message string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(model.ErrorResponse{
		Error: message,
	})
}
