package msgpush

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha1"
	"crypto/subtle"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"encoding/xml"
	"fmt"
	"sort"
	"strings"
)

type MsgCrypt struct {
	token  string
	aesKey []byte // 32 bytes, decoded from EncodingAESKey
	appID  string
}

type encryptedEnvelope struct {
	XMLName    xml.Name `xml:"xml"`
	ToUserName string   `xml:"ToUserName"`
	Encrypt    string   `xml:"Encrypt"`
}

type encryptedReply struct {
	XMLName      xml.Name `xml:"xml"`
	Encrypt      string   `xml:"Encrypt"`
	MsgSignature string   `xml:"MsgSignature"`
	TimeStamp    string   `xml:"TimeStamp"`
	Nonce        string   `xml:"Nonce"`
}

func NewMsgCrypt(token, encodingAESKey, appID string) (*MsgCrypt, error) {
	if len(encodingAESKey) != 43 {
		return nil, fmt.Errorf("invalid EncodingAESKey length: %d, expected 43", len(encodingAESKey))
	}

	aesKey, err := base64.StdEncoding.DecodeString(encodingAESKey + "=")
	if err != nil {
		return nil, fmt.Errorf("failed to decode EncodingAESKey: %w", err)
	}

	if len(aesKey) != 32 {
		return nil, fmt.Errorf("decoded AES key length: %d, expected 32", len(aesKey))
	}

	return &MsgCrypt{
		token:  token,
		aesKey: aesKey,
		appID:  appID,
	}, nil
}

func (mc *MsgCrypt) DecryptMessage(msgSignature, timestamp, nonce string, body []byte) ([]byte, error) {
	var env encryptedEnvelope
	if err := xml.Unmarshal(body, &env); err != nil {
		return nil, fmt.Errorf("failed to unmarshal encrypted envelope: %w", err)
	}

	sig := calcMsgSignature(mc.token, timestamp, nonce, env.Encrypt)
	if subtle.ConstantTimeCompare([]byte(sig), []byte(msgSignature)) != 1 {
		return nil, fmt.Errorf("message signature verification failed")
	}

	plaintext, err := mc.decrypt(env.Encrypt)
	if err != nil {
		return nil, fmt.Errorf("failed to decrypt message: %w", err)
	}

	return plaintext, nil
}

func (mc *MsgCrypt) EncryptMessage(plainXML []byte, timestamp, nonce string) ([]byte, error) {
	encrypted, err := mc.encrypt(plainXML)
	if err != nil {
		return nil, fmt.Errorf("failed to encrypt message: %w", err)
	}

	sig := calcMsgSignature(mc.token, timestamp, nonce, encrypted)

	reply := encryptedReply{
		Encrypt:      encrypted,
		MsgSignature: sig,
		TimeStamp:    timestamp,
		Nonce:        nonce,
	}

	return xml.Marshal(reply)
}

func (mc *MsgCrypt) DecryptEchoStr(msgSignature, timestamp, nonce, echostr string) (string, error) {
	sig := calcMsgSignature(mc.token, timestamp, nonce, echostr)
	if subtle.ConstantTimeCompare([]byte(sig), []byte(msgSignature)) != 1 {
		return "", fmt.Errorf("echostr signature verification failed")
	}

	plaintext, err := mc.decrypt(echostr)
	if err != nil {
		return "", fmt.Errorf("failed to decrypt echostr: %w", err)
	}

	return string(plaintext), nil
}

func (mc *MsgCrypt) decrypt(ciphertext string) ([]byte, error) {
	cipherData, err := base64.StdEncoding.DecodeString(ciphertext)
	if err != nil {
		return nil, fmt.Errorf("base64 decode failed: %w", err)
	}

	plainData, err := cbcDecrypt(mc.aesKey, cipherData)
	if err != nil {
		return nil, err
	}

	plainData, err = pkcs7Unpad(plainData, 32)
	if err != nil {
		return nil, err
	}

	if len(plainData) < 20 {
		return nil, fmt.Errorf("decrypted data too short")
	}

	msgLen := binary.BigEndian.Uint32(plainData[16:20])
	if uint32(len(plainData)) < 20+msgLen {
		return nil, fmt.Errorf("invalid message length in decrypted data")
	}

	content := plainData[20 : 20+msgLen]
	appID := string(plainData[20+msgLen:])

	if appID != mc.appID {
		return nil, fmt.Errorf("appID mismatch: got %s, expected %s", appID, mc.appID)
	}

	return content, nil
}

func (mc *MsgCrypt) encrypt(plaintext []byte) (string, error) {
	randomBytes := make([]byte, 16)
	if _, err := rand.Read(randomBytes); err != nil {
		return "", fmt.Errorf("failed to generate random bytes: %w", err)
	}

	msgLen := make([]byte, 4)
	binary.BigEndian.PutUint32(msgLen, uint32(len(plaintext)))

	buf := make([]byte, 0, 20+len(plaintext)+len(mc.appID))
	buf = append(buf, randomBytes...)
	buf = append(buf, msgLen...)
	buf = append(buf, plaintext...)
	buf = append(buf, []byte(mc.appID)...)

	padded := pkcs7Pad(buf, 32)

	encrypted, err := cbcEncrypt(mc.aesKey, padded)
	if err != nil {
		return "", err
	}

	return base64.StdEncoding.EncodeToString(encrypted), nil
}

func calcMsgSignature(token, timestamp, nonce, encrypt string) string {
	params := []string{token, timestamp, nonce, encrypt}
	sort.Strings(params)

	h := sha1.New()
	h.Write([]byte(strings.Join(params, "")))
	return hex.EncodeToString(h.Sum(nil))
}

func pkcs7Pad(data []byte, blockSize int) []byte {
	padding := blockSize - len(data)%blockSize
	padBytes := make([]byte, padding)
	for i := range padBytes {
		padBytes[i] = byte(padding)
	}
	return append(data, padBytes...)
}

func pkcs7Unpad(data []byte, blockSize int) ([]byte, error) {
	if len(data) == 0 {
		return nil, fmt.Errorf("pkcs7 unpad: empty data")
	}
	if len(data)%blockSize != 0 {
		return nil, fmt.Errorf("pkcs7 unpad: data length %d not multiple of block size %d", len(data), blockSize)
	}

	padding := int(data[len(data)-1])
	if padding == 0 || padding > blockSize {
		return nil, fmt.Errorf("pkcs7 unpad: invalid padding value %d", padding)
	}

	for i := len(data) - padding; i < len(data); i++ {
		if data[i] != byte(padding) {
			return nil, fmt.Errorf("pkcs7 unpad: invalid padding")
		}
	}

	return data[:len(data)-padding], nil
}

//
func cbcEncrypt(key, plaintext []byte) ([]byte, error) {
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, fmt.Errorf("aes new cipher: %w", err)
	}

	iv := key[:aes.BlockSize]
	mode := cipher.NewCBCEncrypter(block, iv)

	ciphertext := make([]byte, len(plaintext))
	mode.CryptBlocks(ciphertext, plaintext)

	return ciphertext, nil
}

func cbcDecrypt(key, ciphertext []byte) ([]byte, error) {
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, fmt.Errorf("aes new cipher: %w", err)
	}

	if len(ciphertext)%aes.BlockSize != 0 {
		return nil, fmt.Errorf("ciphertext length %d not multiple of AES block size", len(ciphertext))
	}

	iv := key[:aes.BlockSize]
	mode := cipher.NewCBCDecrypter(block, iv)

	plaintext := make([]byte, len(ciphertext))
	mode.CryptBlocks(plaintext, ciphertext)

	return plaintext, nil
}
