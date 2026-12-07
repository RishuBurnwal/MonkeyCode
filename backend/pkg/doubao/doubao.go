package doubao

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"

	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/config"
	"github.com/chaitin/MonkeyCode/backend/pkg/asr"
)

const defaultEndWindowSize = 500

const DefaultURL = "wss://openspeech.bytedance.com/api/v3/sauc/bigmodel_async"

func NewDoubao(cfg *config.Config, logger *slog.Logger) *Doubao {
	dcfg := cfg.Doubao
	if dcfg.AppKey == "" || dcfg.ResourceID == "" {
		return nil
	}
	if dcfg.URL == "" {
		dcfg.URL = DefaultURL
	}
	return &Doubao{cfg: dcfg, logger: logger.With("pkg", "doubao")}
}

//
func (d *Doubao) NewSession(ctx context.Context, userID uuid.UUID, p asr.Param) (asr.Session, error) {
	format := p.Format
	if format == "" {
		format = "pcm"
	}
	if !isSupportedFormat(format) {
		return nil, errors.New("doubao: unsupported format: " + format)
	}

	corpus, err := buildCorpus(d.cfg, p.HotWords)
	if err != nil {
		return nil, err
	}

	payload := fullClientPayload{
		User: userMeta{Uid: userID.String()},
		Audio: audioMeta{
			Format:  format,
			Codec:   "raw",
			Rate:    16000,
			Bits:    16,
			Channel: 1,
		},
		Request: requestMeta{
			ModelName:       "bigmodel",
			EnableNonstream: true,
			EnableITN:       true,
			EnablePUNC:      true,
			EnableDDC:       p.Disfluency,
			ShowUtterances:  true,
			EndWindowSize:   defaultEndWindowSize,
			Corpus:          corpus,
		},
	}

	conn, requestID, logid, err := dialDoubao(ctx, d.cfg.URL, d.cfg.AppKey, d.cfg.ResourceID, payload)
	if err != nil {
		return nil, err
	}

	sessionID := uuid.NewString()
	s := newSession(conn, d.logger.With("session_id", sessionID, "logid", logid), sessionID, requestID, logid)

	recvCtx, cancel := context.WithCancel(context.Background())
	s.cancelRecv = cancel
	go s.recvLoop(recvCtx)

	s.emit(asr.Event{Type: asr.EventReady, Logid: logid})

	return s, nil
}

func isSupportedFormat(f string) bool {
	switch f {
	case "pcm", "wav", "ogg", "mp3":
		return true
	}
	return false
}

func buildCorpus(cfg config.Doubao, hotWords []string) (*corpusMeta, error) {
	ctxStr, err := buildHotwordsContext(hotWords)
	if err != nil {
		return nil, err
	}
	if cfg.BoostingTableID == "" && cfg.BoostingTableName == "" && ctxStr == "" {
		return nil, nil
	}
	return &corpusMeta{
		BoostingTableID:   cfg.BoostingTableID,
		BoostingTableName: cfg.BoostingTableName,
		Context:           ctxStr,
	}, nil
}

func buildHotwordsContext(words []string) (string, error) {
	type hotword struct {
		Word string `json:"word"`
	}
	payload := struct {
		Hotwords []hotword `json:"hotwords"`
	}{}
	for _, w := range words {
		if w == "" {
			continue
		}
		payload.Hotwords = append(payload.Hotwords, hotword{Word: w})
	}
	if len(payload.Hotwords) == 0 {
		return "", nil
	}
	b, err := json.Marshal(payload)
	if err != nil {
		return "", err
	}
	return string(b), nil
}

var _ asr.Transcriber = (*Doubao)(nil)
