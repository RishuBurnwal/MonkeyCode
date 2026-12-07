package request

import (
	"context"
	"net/http"
)

type ReqOpt func(c *Client)

type Opt func(ctx *Ctx)

func WithDebug() ReqOpt {
	return func(c *Client) {
		c.debug = true
	}
}

func WithClient(client *http.Client) ReqOpt {
	return func(c *Client) {
		c.client = client
	}
}

func WithTransport(tr *http.Transport) ReqOpt {
	return func(c *Client) {
		c.tr = tr
	}
}

func WithHeader(h Header) Opt {
	return func(ctx *Ctx) {
		if ctx.header == nil {
			ctx.header = make(Header, len(h))
		}
		for k, v := range h {
			ctx.header[k] = v
		}
	}
}

func WithQuery(q Query) Opt {
	return func(ctx *Ctx) {
		ctx.query = q
	}
}

func WithBody(body any) Opt {
	return func(ctx *Ctx) {
		ctx.body = body
	}
}

func WithContentType(contentType string) Opt {
	return func(ctx *Ctx) {
		ctx.contentType = contentType
	}
}

func WithHook(hook func(http.Header)) Opt {
	return func(ctx *Ctx) {
		ctx.hook = hook
	}
}

func WithContext(c context.Context) Opt {
	return func(ctx *Ctx) {
		ctx.ctx = c
	}
}

func WithHTTPClient(client *http.Client) Opt {
	return func(ctx *Ctx) {
		ctx.client = client
	}
}
