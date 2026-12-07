//
package doubao

import (
	"log/slog"

	"github.com/chaitin/MonkeyCode/backend/config"
)

const (
	protocolVersion = 0b0001
	headerSizeValue = 0b0001
)

const (
	msgTypeFullClientReq  byte = 0b0001
	msgTypeAudioOnlyReq   byte = 0b0010
	msgTypeFullServerResp byte = 0b1001
	msgTypeServerError    byte = 0b1111
)

const (
	flagNoSeq      byte = 0b0000
	flagPosSeq     byte = 0b0001
	flagNegNoSeq   byte = 0b0010
	flagNegWithSeq byte = 0b0011
)

const (
	serNoSer byte = 0b0000
	serJSON  byte = 0b0001

	cmpNone byte = 0b0000
	cmpGzip byte = 0b0001
)

type Doubao struct {
	cfg    config.Doubao
	logger *slog.Logger
}

type fullClientPayload struct {
	User    userMeta    `json:"user"`
	Audio   audioMeta   `json:"audio"`
	Request requestMeta `json:"request"`
}

type userMeta struct {
	Uid string `json:"uid,omitempty"`
}

type audioMeta struct {
	Format  string `json:"format,omitempty"`
	Codec   string `json:"codec,omitempty"`
	Rate    int    `json:"rate,omitempty"`
	Bits    int    `json:"bits,omitempty"`
	Channel int    `json:"channel,omitempty"`
}

type requestMeta struct {
	ModelName string `json:"model_name"`
	EnableNonstream bool `json:"enable_nonstream,omitempty"`
	EnableITN       bool `json:"enable_itn"`
	EnablePUNC      bool `json:"enable_punc"`
	EnableDDC       bool `json:"enable_ddc"`
	ShowUtterances  bool `json:"show_utterances"`
	EndWindowSize int `json:"end_window_size,omitempty"`
	Corpus *corpusMeta `json:"corpus,omitempty"`
}

type corpusMeta struct {
	BoostingTableID   string `json:"boosting_table_id,omitempty"`
	BoostingTableName string `json:"boosting_table_name,omitempty"`
	Context string `json:"context,omitempty"`
}

type serverRespPayload struct {
	AudioInfo struct {
		Duration int `json:"duration"`
	} `json:"audio_info"`
	Result struct {
		Text       string      `json:"text"`
		Utterances []utterance `json:"utterances,omitempty"`
	} `json:"result"`
	Error string `json:"error,omitempty"`
}

type utterance struct {
	Definite  bool   `json:"definite"`
	StartTime int    `json:"start_time"`
	EndTime   int    `json:"end_time"`
	Text      string `json:"text"`
}

type serverErrorPayload struct {
	Error string `json:"error,omitempty"`
}

type parsedFrame struct {
	messageType byte
	isLastPkg   bool
	sequence    int32
	errorCode   uint32
	payload     []byte
}
