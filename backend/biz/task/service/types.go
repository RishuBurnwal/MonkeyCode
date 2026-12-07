package service

type lokiEntry struct {
	Data  string `json:"data"`
	Event string `json:"event"`
}

type userReply struct {
	AnswersJSON string `json:"answers_json"`
}

type userInputPayload struct {
	Content     []byte           `json:"content"`
	Attachments []taskAttachment `json:"attachments"`
}

type userInputStoragePayload struct {
	Encoding    string           `json:"encoding"`
	Content     string           `json:"content"`
	Attachments []taskAttachment `json:"attachments"`
}

type taskAttachment struct {
	URL      string `json:"url"`
	Filename string `json:"filename"`
}

type agentMsgChunk struct {
	Content wsContent `json:"content"`
}

type wsData struct {
	SessionID string   `json:"sessionId"`
	Update    wsUpdate `json:"update"`
}

type wsUpdate struct {
	SessionUpdate string    `json:"sessionUpdate"`
	Content       wsContent `json:"content"`
}

type wsContent struct {
	Type    string `json:"type"`
	Text    string `json:"text"`
	Content string `json:"content"`
	Message string `json:"message"`
}
