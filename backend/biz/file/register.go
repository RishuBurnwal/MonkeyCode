package file

import (
	"github.com/samber/do"

	v1 "github.com/chaitin/MonkeyCode/backend/biz/file/handler/v1"
)

func ProvideFile(i *do.Injector) {
	do.Provide(i, v1.NewFileHandler)
}

func InvokeFile(i *do.Injector) {
	do.MustInvoke[*v1.FileHandler](i)
}
