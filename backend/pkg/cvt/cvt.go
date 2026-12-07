package cvt

import (
	"slices"
)

func Iter[T any, R any](ts []T, fn func(int, T) R) []R {
	r := make([]R, len(ts))
	for i, v := range ts {
		r[i] = fn(i, v)
	}
	return r
}

func IterToMap[T any, K comparable, V any](ts []T, fn func(int, T) (K, V)) map[K]V {
	m := make(map[K]V)
	for i, v := range ts {
		k, v := fn(i, v)
		m[k] = v
	}
	return m
}

func ForEach[T any](ts []T, fn func(int, T)) {
	for i, t := range ts {
		fn(i, t)
	}
}

func Filter[T any, R any](ts []T, fn func(int, T) (R, bool)) []R {
	r := make([]R, 0)
	for i, v := range ts {
		if res, ok := fn(i, v); ok {
			r = append(r, res)
		}
	}
	return r
}

func Unique[T comparable](ts []T) []T {
	m := make(map[T]struct{})
	news := make([]T, 0)
	for _, v := range ts {
		if _, ok := m[v]; ok {
			continue
		}

		m[v] = struct{}{}
		news = append(news, v)
	}
	return news
}

func UniqueFn[T any, K comparable](ts []T, fn func(T) K) []T {
	m := make(map[K]struct{})
	news := make([]T, 0)
	for _, v := range ts {
		k := fn(v)
		if _, ok := m[k]; ok {
			continue
		}

		m[k] = struct{}{}
		news = append(news, v)
	}
	return news
}

func Union[T comparable](a, b []T) []T {
	return Unique(append(a, b...))
}

func Intersection[T comparable](a, b []T) []T {
	return Filter(a, func(i int, t T) (T, bool) {
		return t, slices.Contains(b, t)
	})
}

func Difference[T comparable](a, b []T) []T {
	return Filter(a, func(i int, t T) (T, bool) {
		return t, !slices.Contains(b, t)
	})
}

func GroupBy[T any, K comparable, V any](collection []T, fn func(item T) (K, V)) map[K][]V {
	result := map[K][]V{}

	for _, item := range collection {
		k, v := fn(item)

		result[k] = append(result[k], v)
	}

	return result
}

func SumBy[K comparable, T any](ts []T, fn func(item T) K) map[K]int64 {
	result := map[K]int64{}
	for _, item := range ts {
		k := fn(item)
		result[k]++
	}
	return result
}

func MapToList[K comparable, V any, R any](m map[K]V, fn func(K, V) R) []R {
	r := make([]R, 0)
	for k, v := range m {
		r = append(r, fn(k, v))
	}
	return r
}

func NilWithZero[T any, R any](t *T, fn func(*T) R) R {
	if t != nil {
		return fn(t)
	}
	var b R
	return b
}

func ZeroWithDefault[T comparable](t T, def T) T {
	var zero T
	if t == zero {
		return def
	}
	return t
}

func NilWithDefault[T any](t, def *T) *T {
	if t != nil {
		return t
	}
	return def
}

func Contains[T any](ts []T, fn func(T) bool) bool {
	return slices.ContainsFunc(ts, fn)
}

func GetN[T any](ts []T, i int) T {
	if len(ts) > i {
		return ts[i]
	}
	var t T
	return t
}

func RangeByStep[T any](ts []T, step int, fn func([]T)) {
	for len(ts) > 0 {
		if len(ts) < step {
			fn(ts)
			ts = nil
		} else {
			fn(ts[:step])
			ts = ts[step:]
		}
	}
}

func EqualIfNotZero[T comparable](a, b T) bool {
	var zero T
	if b == zero {
		return true
	}

	return a == b
}

func CanditionVar[T any](fn ...func() (T, bool)) T {
	var t T
	for _, f := range fn {
		if v, ok := f(); ok {
			return v
		}
	}
	return t
}

type Identifier interface {
	GetID() string
}

func TopN[T Identifier](ts []T, n int) []T {
	all := make(map[string]T)
	counter := make(map[string]int)
	for _, t := range ts {
		counter[t.GetID()]++
		all[t.GetID()] = t
	}

	res := make([]T, 0)
	for range n {
		maxID := ""
		maxC := 0
		for k, c := range counter {
			if c > maxC {
				maxC = c
				maxID = k
			}
		}
		if maxID == "" {
			break
		}
		res = append(res, all[maxID])
		delete(counter, maxID)
	}
	return res
}

func Assert[T any](a any) T {
	if t, ok := a.(T); ok {
		return t
	}
	var t T
	return t
}

type Fromer[A, B any] interface {
	From(a A) B
}

func From[A, B any](a A, f Fromer[A, B]) B {
	return f.From(a)
}

func Zero[T any]() *T {
	var zero T
	return &zero
}
