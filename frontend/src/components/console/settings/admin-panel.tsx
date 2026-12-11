import { useEffect, useState, type SyntheticEvent } from "react"
import {
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Separator } from "@/components/ui/separator"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { apiRequest } from "@/utils/requestUtils"
import { captchaChallenge } from "@/utils/common"
import { toast } from "sonner"
import type { DomainAdminPanel } from "@/api/Api"
import { useTranslation } from "react-i18next"

export default function AdminPanel() {
  const { t } = useTranslation()

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<DomainAdminPanel | null>(null)
  const [iframeKey, setIframeKey] = useState(0)
  const [showPassword, setShowPassword] = useState(false)
  const [previewNeedsSignIn, setPreviewNeedsSignIn] = useState(false)
  const [signingIn, setSigningIn] = useState(false)

  useEffect(() => {
    let active = true
    apiRequest("v1UsersAdminPanelList", {}, [], (resp) => {
      if (!active) return
      if (resp.code === 0) {
        setData(resp.data || null)
      } else {
        toast.error(t("consoleSettings.admin.loadFailed", { message: resp.message }))
      }
      setLoading(false)
    }, () => {
      if (active) setLoading(false)
    })
    return () => {
      active = false
    }
  }, [t])

  const url = data
    ? window.location.origin + (data.manager_path || "/manager")
    : ""

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(t("consoleSettings.admin.copied"))
    } catch {
      toast.error(t("consoleSettings.admin.copyFailed"))
    }
  }

  const handleOpenInBrowser = () => {
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer")
    }
  }

  // The manager console keeps its own (team) session, separate from the console
  // session. Signing in here with the seeded admin credentials sets that cookie
  // in this browser, after which the embedded panel renders for real.
  const handleSignIn = async () => {
    if (!data?.admin_email) {
      toast.error(t("consoleSettings.admin.signInFailed", { message: "-" }))
      return
    }
    setSigningIn(true)
    const captchaToken = await captchaChallenge()
    if (!captchaToken) {
      toast.error(t("consoleSettings.admin.signInCaptchaFailed"))
      setSigningIn(false)
      return
    }
    apiRequest("v1TeamsUsersLoginCreate", {
      email: data.admin_email,
      password: data.admin_password || "",
      captcha_token: captchaToken,
    }, [], (resp) => {
      if (resp.code === 0) {
        toast.success(t("consoleSettings.admin.signInSuccess"))
        setPreviewNeedsSignIn(false)
        setIframeKey((key) => key + 1)
      } else {
        toast.error(t("consoleSettings.admin.signInFailed", { message: resp.message }))
      }
      setSigningIn(false)
    }, () => {
      setSigningIn(false)
    })
  }

  // The manager console needs its own (team) session. When this instance has no
  // manager session yet, the embedded page redirects to the signed-out landing
  // page; detect that so we can explain it instead of showing a blank panel.
  const handleIframeLoad = (event: SyntheticEvent<HTMLIFrameElement>) => {
    try {
      const path = event.currentTarget.contentDocument?.location?.pathname || ""
      const managerPath = data?.manager_path || "/manager"
      setPreviewNeedsSignIn(path === "" || !path.startsWith(managerPath))
    } catch {
      // Cross-origin frame: cannot inspect, assume it rendered.
      setPreviewNeedsSignIn(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner className="size-6" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex h-full items-center justify-center">
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShieldCheck />
            </EmptyMedia>
            <EmptyTitle>{t("consoleSettings.admin.title")}</EmptyTitle>
            <EmptyDescription>{t("consoleSettings.admin.empty")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 pb-4">
        <div className="flex items-center gap-2 font-semibold leading-none">
          <ShieldCheck />
          {t("consoleSettings.admin.title")}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("consoleSettings.admin.description")}
        </p>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">{t("consoleSettings.admin.urlLabel")}</span>
          <p className="text-sm text-muted-foreground">
            {t("consoleSettings.admin.urlDescription")}
          </p>
          <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-2">
            <code className="min-w-0 flex-1 truncate font-mono text-xs">{url}</code>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => handleCopy(url)}
              aria-label={t("consoleSettings.admin.copy")}
            >
              <Copy className="size-4" />
            </Button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b bg-muted/40 px-2 py-1.5">
            <span className="truncate font-mono text-xs text-muted-foreground">{url}</span>
            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setIframeKey((key) => key + 1)}
                aria-label={t("consoleSettings.admin.refresh")}
              >
                <RefreshCw className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={handleOpenInBrowser}
                aria-label={t("consoleSettings.admin.openInBrowser")}
              >
                <ExternalLink className="size-4" />
              </Button>
            </div>
          </div>
          <iframe
            key={iframeKey}
            src={url}
            title={t("consoleSettings.admin.title")}
            onLoad={handleIframeLoad}
            className="min-h-64 w-full flex-1"
          />
        </div>

        {previewNeedsSignIn && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-700 dark:text-amber-300">
            <span>{t("consoleSettings.admin.previewHint")}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSignIn}
              disabled={signingIn}
            >
              {signingIn ? <Spinner className="size-4" /> : <ShieldCheck className="size-4" />}
              {signingIn
                ? t("consoleSettings.admin.signingIn")
                : t("consoleSettings.admin.signIn")}
            </Button>
          </div>
        )}

        <Button type="button" variant="outline" className="w-fit" onClick={handleOpenInBrowser}>
          <ExternalLink />
          {t("consoleSettings.admin.openInBrowser")}
        </Button>

        <div className="flex flex-col gap-3 rounded-md border p-3">
          <div>
            <div className="text-sm font-medium">
              {t("consoleSettings.admin.credentialsTitle")}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("consoleSettings.admin.credentialsDescription")}
            </p>
          </div>

          {data.edition && (
            <>
              <div className="flex items-center justify-between gap-3">
                <span className="shrink-0 text-sm text-muted-foreground">
                  {t("consoleSettings.admin.editionLabel")}
                </span>
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-mono text-sm">{data.edition}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleCopy(String(data.edition))}
                    aria-label={t("consoleSettings.admin.copy")}
                  >
                    <Copy className="size-4" />
                  </Button>
                </div>
              </div>
              <Separator />
            </>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="shrink-0 text-sm text-muted-foreground">
              {t("consoleSettings.admin.emailLabel")}
            </span>
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-mono text-sm">{data.admin_email || "-"}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => handleCopy(data.admin_email || "")}
                aria-label={t("consoleSettings.admin.copy")}
              >
                <Copy className="size-4" />
              </Button>
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-3">
            <span className="shrink-0 text-sm text-muted-foreground">
              {t("consoleSettings.admin.passwordLabel")}
            </span>
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-mono text-sm">
                {showPassword ? data.admin_password || "-" : "••••••••"}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={
                  showPassword
                    ? t("consoleSettings.admin.hide")
                    : t("consoleSettings.admin.show")
                }
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => handleCopy(data.admin_password || "")}
                aria-label={t("consoleSettings.admin.copy")}
              >
                <Copy className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
