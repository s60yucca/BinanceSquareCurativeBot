package model

// RewriteRequest is the JSON body sent from the Chrome extension.
type RewriteRequest struct {
	Text string `json:"text"`
	Tone string `json:"tone"`
}

// RewriteResponse is the structured JSON returned to the extension.
// The publisher uses each field separately: $coin at beginning, body in middle, #tags at end.
type RewriteResponse struct {
	Coin string   `json:"coin"`
	Body string   `json:"body"`
	Tags []string `json:"tags"`
}

// ErrorResponse is returned for any API error.
type ErrorResponse struct {
	Error   string `json:"error"`
	Details string `json:"details,omitempty"`
}
