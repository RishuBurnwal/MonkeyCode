package v1

import (
	"context"
	"encoding/base64"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"mime"
	"net/http"
	"path"
	"strings"
	"time"

	"github.com/GoYoko/web"
	"github.com/labstack/echo/v4"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/middleware"
	"github.com/chaitin/MonkeyCode/backend/pkg/taskflow"
)

const (
	maxUploadFileSize          int64 = 10 * 1024 * 1024
	maxUploadMultipartOverhead int64 = 1024 * 1024
)

func validateUploadFileSize(size int64) error {
	if size > maxUploadFileSize {
		return errcode.ErrFileTooLarge
	}
	return nil
}

type FileHandler struct {
	logger   *slog.Logger
	taskflow taskflow.Clienter
	usecase  domain.HostUsecase
}

func downloadFilename(name string) string {
	name = strings.ReplaceAll(name, "\\", "/")
	name = path.Base(strings.TrimRight(name, "/"))
	name = strings.Map(func(r rune) rune {
		if r < 0x20 || r == 0x7f {
			return -1
		}
		return r
	}, name)
	name = strings.TrimSpace(name)
	if name == "" || name == "." || name == ".." || name == "/" {
		return "download"
	}
	return name
}

func NewFileHandler(i *do.Injector) (*FileHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)

	f := &FileHandler{
		logger:   do.MustInvoke[*slog.Logger](i).With("module", "handler.file"),
		taskflow: do.MustInvoke[taskflow.Clienter](i),
		usecase:  do.MustInvoke[domain.HostUsecase](i),
	}

	g := w.Group("/api/v1/users")
	g.Use(auth.Auth(), targetActive.TargetActive())

	g.GET("/folders", web.BindHandler(f.ListFolder))
	g.POST("/folders", web.BindHandler(f.Mkdir))
	g.PUT("/files/move", web.BindHandler(f.Move))
	g.POST("/files/copy", web.BindHandler(f.Copy))
	g.DELETE("/files", web.BindHandler(f.Delete))
	g.PUT("/files/save", web.BindHandler(f.Save))
	g.POST("/files/upload", web.BaseHandler(f.Upload))
	g.GET("/files/download", web.BindHandler(f.Download))

	return f, nil
}

func wraperr(err error, path string) error {
	if err == nil {
		return err
	}
	if strings.Contains(err.Error(), "permission denied") {
		return errcode.ErrFilePermisionDenied.Wrap(err).WithParam("file", path)
	}
	if strings.Contains(err.Error(), "stream not found") {
		return errcode.ErrStreamDisconnect.Wrap(err)
	}
	if strings.Contains(err.Error(), "virtual_machine not found") {
		return errcode.ErrVmRemoved.Wrap(err)
	}
	return errcode.ErrFileOp.Wrap(err)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/folders [get]
func (f *FileHandler) ListFolder(c *web.Context, req domain.FilePathReq) error {
	user := middleware.GetUser(c)
	return wraperr(f.usecase.WithVMPermission(c.Request().Context(), user.ID, req.ID, func(v *domain.VirtualMachine) error {
		fs, err := f.taskflow.FileManager().Operate(c.Request().Context(), taskflow.FileReq{
			ID:      req.ID,
			Operate: taskflow.FileOpList,
			Path:    req.Path,
		})
		if err != nil {
			return err
		}
		return c.Success(fs)
	}), req.Path)
}

//
//	@Accept			multipart/form-data
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/folders [post]
func (f *FileHandler) Mkdir(c *web.Context, req domain.FilePathReq) error {
	user := middleware.GetUser(c)
	return wraperr(f.usecase.WithVMPermission(c.Request().Context(), user.ID, req.ID, func(v *domain.VirtualMachine) error {
		_, err := f.taskflow.FileManager().Operate(c.Request().Context(), taskflow.FileReq{
			ID:      req.ID,
			Operate: taskflow.FileOpMkdir,
			Path:    req.Path,
		})
		if err != nil {
			f.logger.With("error", err).ErrorContext(c.Request().Context(), "failed to mkdir")
			return err
		}
		return c.Success(nil)
	}), req.Path)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/files/move [put]
func (f *FileHandler) Move(c *web.Context, req domain.FileChangeReq) error {
	user := middleware.GetUser(c)
	return wraperr(f.usecase.WithVMPermission(c.Request().Context(), user.ID, req.ID, func(v *domain.VirtualMachine) error {
		_, err := f.taskflow.FileManager().Operate(c.Request().Context(), taskflow.FileReq{
			ID:      req.ID,
			Operate: taskflow.FileOpMove,
			Source:  req.Source,
			Target:  req.Target,
		})
		if err != nil {
			return err
		}
		return c.Success(nil)
	}), req.Source)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/files/copy [post]
func (f *FileHandler) Copy(c *web.Context, req domain.FileChangeReq) error {
	user := middleware.GetUser(c)
	return wraperr(f.usecase.WithVMPermission(c.Request().Context(), user.ID, req.ID, func(v *domain.VirtualMachine) error {
		_, err := f.taskflow.FileManager().Operate(c.Request().Context(), taskflow.FileReq{
			ID:      req.ID,
			Operate: taskflow.FileOpCopy,
			Source:  req.Source,
			Target:  req.Target,
		})
		if err != nil {
			return err
		}
		return c.Success(nil)
	}), req.Source)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/files [delete]
func (f *FileHandler) Delete(c *web.Context, req domain.FilePathReq) error {
	user := middleware.GetUser(c)
	return wraperr(f.usecase.WithVMPermission(c.Request().Context(), user.ID, req.ID, func(v *domain.VirtualMachine) error {
		_, err := f.taskflow.FileManager().Operate(c.Request().Context(), taskflow.FileReq{
			ID:      req.ID,
			Operate: taskflow.FileOpDelete,
			Path:    req.Path,
		})
		if err != nil {
			return err
		}
		return c.Success(nil)
	}), req.Path)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/files/save [put]
func (f *FileHandler) Save(c *web.Context, req domain.FileSaveReq) error {
	user := middleware.GetUser(c)
	return wraperr(f.usecase.WithVMPermission(c.Request().Context(), user.ID, req.ID, func(v *domain.VirtualMachine) error {
		_, err := f.taskflow.FileManager().Operate(c.Request().Context(), taskflow.FileReq{
			ID:      req.ID,
			Operate: taskflow.FileOpSave,
			Path:    req.Path,
			Content: req.Content,
		})
		if err != nil {
			return err
		}
		return c.Success(nil)
	}), req.Path)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/files/upload [post]
func (f *FileHandler) Upload(c *web.Context) error {
	id := c.QueryParam("id")
	path := c.QueryParam("path")
	f.logger.With("id", id, "path", path).DebugContext(c.Request().Context(), "upload file")

	user := middleware.GetUser(c)
	if err := f.usecase.WithVMPermission(c.Request().Context(), user.ID, id, func(v *domain.VirtualMachine) error {
		return nil
	}); err != nil {
		return wraperr(err, path)
	}

	c.Request().Body = http.MaxBytesReader(c.Response().Writer, c.Request().Body, maxUploadFileSize+maxUploadMultipartOverhead)
	fh, err := c.FormFile("file")
	if err != nil {
		var maxBytesErr *http.MaxBytesError
		if errors.As(err, &maxBytesErr) {
			return errcode.ErrFileTooLarge
		}
		return err
	}
	if err := validateUploadFileSize(fh.Size); err != nil {
		return err
	}
	ff, err := fh.Open()
	if err != nil {
		return fmt.Errorf("failed to open file %s", err)
	}
	defer ff.Close()

	ctx := c.Request().Context()
	const (
		uploadChunkSize  = 1 * 1024 * 1024
		uploadQueueDepth = 16
	)
	data := make(chan []byte, uploadQueueDepth)
	errChan := make(chan error, 1)
	done := make(chan struct{})

	readerCtx, cancelReader := context.WithCancel(ctx)
	defer cancelReader()

	go func() {
		buf := make([]byte, uploadChunkSize)
		defer close(data)
		defer close(done)
		for {
			n, err := ff.Read(buf)
			if n > 0 {
				chunk := make([]byte, n)
				copy(chunk, buf[:n])
				select {
				case data <- chunk:
				case <-readerCtx.Done():
					return
				}
			}
			if err == nil {
				continue
			}
			if err == io.EOF {
				break
			}
			f.logger.With("error", err).ErrorContext(ctx, "failed to read upload file")
			select {
			case errChan <- err:
			default:
			}
			return
		}
	}()

	uploadErr := f.taskflow.FileManager().Upload(ctx, taskflow.FileReq{
		ID:   id,
		Path: path,
	}, data)

	cancelReader()

	if uploadErr != nil {
		// Best effort: unblock a stalled reader so we can return the upload error promptly.
		if closeErr := ff.Close(); closeErr != nil {
			f.logger.With("error", closeErr).DebugContext(ctx, "failed to close upload file after cancel")
		}
	}

	waitTimeout := 5 * time.Second
	if uploadErr != nil {
		waitTimeout = 200 * time.Millisecond
	}

	timer := time.NewTimer(waitTimeout)
	defer timer.Stop()
	select {
	case <-done:
	case <-timer.C:
		f.logger.ErrorContext(ctx, "timeout waiting for reader goroutine to exit")
		if uploadErr != nil {
			return wraperr(uploadErr, path)
		}
		return fmt.Errorf("timeout waiting for file reader to complete")
	}

	select {
	case err := <-errChan:
		if uploadErr == nil {
			return wraperr(err, path)
		}
		f.logger.With("read_error", err, "upload_error", uploadErr).ErrorContext(ctx, "multiple errors during upload")
		return wraperr(uploadErr, path)
	default:
	}

	if uploadErr != nil {
		return wraperr(uploadErr, path)
	}

	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/files/download [get]
func (f *FileHandler) Download(c *web.Context, req domain.FilePathReq) error {
	user := middleware.GetUser(c)
	if err := f.usecase.WithVMPermission(c.Request().Context(), user.ID, req.ID, func(v *domain.VirtualMachine) error {
		return nil
	}); err != nil {
		if strings.Contains(err.Error(), "virtual_machine not found") {
			c.Response().Header().Set("X-Internal-Error", base64.StdEncoding.EncodeToString([]byte("The development environment has been recycled")))
			return errcode.ErrVmRemoved.Wrap(err)
		}
		c.Response().Header().Set("X-Internal-Error", base64.StdEncoding.EncodeToString([]byte(err.Error())))
		return errcode.ErrFilePermisionDenied.Wrap(err).WithParam("file", req.Path)
	}

	filename := c.QueryParam("filename")
	if filename == "" {
		filename = req.Path
	}
	filename = downloadFilename(filename)

	c.Response().Header().Set("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": filename}))
	c.Response().Header().Set(echo.HeaderContentType, "application/octet-stream")

	err := f.taskflow.FileManager().Download(c.Request().Context(), taskflow.FileReq{
		ID:   req.ID,
		Path: req.Path,
	}, func(size uint64, b []byte) error {
		f.logger.With("size", size, "len", len(b)).DebugContext(c.Request().Context(), "download file chunk")
		if size > 0 {
			c.Response().Header().Set(echo.HeaderContentLength, fmt.Sprintf("%d", size))
		}
		if len(b) > 0 {
			if _, err := c.Response().Writer.Write(b); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		c.Response().Header().Set("X-Internal-Error", base64.StdEncoding.EncodeToString([]byte(err.Error())))
		f.logger.With("error", err, "req", req).ErrorContext(c.Request().Context(), "failed to download file")
		return err
	}

	return nil
}
