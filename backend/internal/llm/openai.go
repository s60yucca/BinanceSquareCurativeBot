package llm

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"strings"

	"github.com/sashabaranov/go-openai"
	"github.com/thohoang/binance-square-curator/backend/internal/model"
)

// Client wraps the OpenAI client and handles prompt engineering for crypto content.
type Client struct {
	api     *openai.Client
	modelID string
}

// NewClient creates a new LLM client. Reads OPENAI_API_KEY from env.
func NewClient() (*Client, error) {
	apiKey := os.Getenv("OPENAI_API_KEY")
	if apiKey == "" {
		return nil, fmt.Errorf("OPENAI_API_KEY environment variable is not set")
	}

	modelID := os.Getenv("OPENAI_MODEL")
	if modelID == "" {
		modelID = "gpt-4o-mini" // Cost-effective default
	}

	config := openai.DefaultConfig(apiKey)

	// Support custom base URL (e.g., for Azure, local models, proxies)
	baseURL := os.Getenv("OPENAI_BASE_URL")
	if baseURL != "" {
		config.BaseURL = baseURL
	}

	return &Client{
		api:     openai.NewClientWithConfig(config),
		modelID: modelID,
	}, nil
}

// Rewrite takes raw scraped text and a tone, and returns a structured
// rewritten post with coin, body, and tags separated.
func (c *Client) Rewrite(ctx context.Context, text string, tone string) (*model.RewriteResponse, error) {
	if tone == "" {
		tone = "Analytical"
	}

	systemPrompt := buildSystemPrompt(tone)
	userPrompt := buildUserPrompt(text)

	resp, err := c.api.CreateChatCompletion(ctx, openai.ChatCompletionRequest{
		Model: c.modelID,
		Messages: []openai.ChatCompletionMessage{
			{
				Role:    openai.ChatMessageRoleSystem,
				Content: systemPrompt,
			},
			{
				Role:    openai.ChatMessageRoleUser,
				Content: userPrompt,
			},
		},
		Temperature:      0.8,
		MaxTokens:        600,
		TopP:             0.95,
		FrequencyPenalty: 0.5,
		PresencePenalty:  0.3,
		ResponseFormat: &openai.ChatCompletionResponseFormat{
			Type: openai.ChatCompletionResponseFormatTypeJSONObject,
		},
	})
	if err != nil {
		return nil, fmt.Errorf("LLM API call failed: %w", err)
	}

	if len(resp.Choices) == 0 {
		return nil, fmt.Errorf("LLM returned no choices")
	}

	raw := resp.Choices[0].Message.Content
	raw = strings.TrimSpace(raw)

	// Parse structured JSON response
	var result model.RewriteResponse
	if err := json.Unmarshal([]byte(raw), &result); err != nil {
		return nil, fmt.Errorf("failed to parse LLM response as JSON: %w\nRaw: %s", err, raw)
	}

	// Validate required fields
	if result.Coin == "" {
		result.Coin = "BTC" // Safe default
	}
	if result.Body == "" {
		return nil, fmt.Errorf("LLM returned empty body")
	}
	if len(result.Tags) == 0 {
		result.Tags = []string{"Crypto", "Web3"}
	}

	return &result, nil
}

// ─── Prompt Engineering ──────────────────────────────────────────

func buildSystemPrompt(tone string) string {
	return fmt.Sprintf(`You are an expert crypto analyst and content creator for Binance Square (Write2Earn program).

Your task is to rewrite the provided text into a unique, engaging crypto post.

TONE: %s

RULES:
1. The output MUST be a valid JSON object with exactly these fields:
   - "coin": The most relevant cryptocurrency ticker (e.g., "BTC", "ETH", "SOL"). Just the ticker symbol, no $ prefix.
   - "body": The rewritten post body. Make it engaging, insightful, and unique. Use bullet points (•) for key data points. The body MUST end with an engaging question that drives comments.
   - "tags": An array of 3-5 relevant hashtag keywords (without # prefix). Use trending crypto topics.

2. The body should be 150-300 words. Not too short, not too long.
3. Use emojis sparingly but effectively (🚀 📊 💡 🔥 ⚡ etc.)
4. NEVER copy the original text verbatim. Rewrite completely.
5. Include specific data points, price levels, or metrics when available.
6. The engaging question at the end should invite opinions, predictions, or discussion.
7. Format for readability with line breaks between paragraphs.

TONE GUIDELINES:
- Analytical: Data-driven, technical analysis, support/resistance levels
- FOMO: Urgency, momentum, "don't miss out", breakout signals
- Educational: Teaching concepts, explaining why, beginner-friendly
- Bullish: Optimistic outlook, growth catalysts, accumulation zones
- Bearish: Cautionary, risk warnings, downside targets
- Neutral: Balanced view, multiple scenarios, "on one hand... on the other"

RESPOND ONLY WITH A VALID JSON OBJECT. No markdown, no code blocks, just raw JSON.`, tone)
}

func buildUserPrompt(text string) string {
	return fmt.Sprintf(`Rewrite the following crypto content into an engaging Binance Square post:

---
%s
---

Remember: Return ONLY a JSON object with "coin", "body", and "tags" fields.`, text)
}
