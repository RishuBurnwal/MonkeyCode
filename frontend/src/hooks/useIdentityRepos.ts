import { useCallback, useEffect, useRef, useState } from "react"

import type { DomainAuthRepository } from "@/api/Api"
import { apiRequest } from "@/utils/requestUtils"

const DEFAULT_PAGE_SIZE = 20
const SEARCH_DEBOUNCE_MS = 300

interface UseIdentityReposOptions {
  enabled?: boolean
  pageSize?: number
}

/**
 */
export function useIdentityRepos(
  identityId: string | undefined,
  { enabled = true, pageSize = DEFAULT_PAGE_SIZE }: UseIdentityReposOptions = {}
) {
  const [repos, setRepos] = useState<DomainAuthRepository[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasNext, setHasNext] = useState(false)
  const [total, setTotal] = useState(0)
  const [keyword, setKeyword] = useState("")
  const [debouncedKeyword, setDebouncedKeyword] = useState("")

  const pageRef = useRef(1)
  const reqIdRef = useRef(0)

  useEffect(() => {
    const id = setTimeout(() => setDebouncedKeyword(keyword.trim()), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(id)
  }, [keyword])

  const fetchPage = useCallback(
    (page: number, kw: string, append: boolean, flush = false) => {
      if (!identityId) return
      const reqId = ++reqIdRef.current
      if (append) setLoadingMore(true)
      else setLoading(true)

      apiRequest(
        "v1UsersGitIdentitiesDetail",
        { page, size: pageSize, keyword: kw || undefined, ...(flush ? { flush: true } : {}) },
        [identityId],
        (resp) => {
          if (reqId !== reqIdRef.current) return
          if (resp.code !== 0) {
            setLoading(false)
            setLoadingMore(false)
            return
          }
          const list: DomainAuthRepository[] = (resp.data?.authorized_repositories || []).filter(
            (r: DomainAuthRepository) => r.url?.trim()
          )
          const pageInfo = resp.data?.repo_page_info
          setRepos((prev) => (append ? [...prev, ...list] : list))
          setHasNext(Boolean(pageInfo?.has_next_page))
          setTotal(pageInfo?.total_count ?? list.length)
          pageRef.current = page
          setLoading(false)
          setLoadingMore(false)
        },
        () => {
          if (reqId !== reqIdRef.current) return
          setLoading(false)
          setLoadingMore(false)
        }
      )
    },
    [identityId, pageSize]
  )

  useEffect(() => {
    if (!enabled || !identityId) {
      reqIdRef.current++
      setRepos([])
      setHasNext(false)
      setTotal(0)
      pageRef.current = 1
      return
    }
    fetchPage(1, debouncedKeyword, false)
  }, [enabled, identityId, debouncedKeyword, fetchPage])

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasNext) return
    fetchPage(pageRef.current + 1, debouncedKeyword, true)
  }, [loading, loadingMore, hasNext, debouncedKeyword, fetchPage])

  const reload = useCallback(
    (flush = false) => {
      fetchPage(1, debouncedKeyword, false, flush)
    },
    [debouncedKeyword, fetchPage]
  )

  return {
    repos,
    loading,
    loadingMore,
    hasNext,
    total,
    keyword,
    setKeyword,
    loadMore,
    reload,
  }
}
