package domain

type FilePathReq struct {
	ID   string `json:"id" query:"id" validate:"required"`
	Path string `json:"path" query:"path" validate:"required"`
}

type FileChangeReq struct {
	ID     string `json:"id" query:"id" validate:"required"`
	Source string `json:"source" query:"source" validate:"required"`
	Target string `json:"target" query:"target" validate:"required"`
}

type FileSaveReq struct {
	ID      string `json:"id" validate:"required"`
	Path    string `json:"path" validate:"required"`
	Content string `json:"content"`
}
