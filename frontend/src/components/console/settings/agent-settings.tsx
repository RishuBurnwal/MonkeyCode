import { useEffect, useState } from "react"
import {
  Check,
  CheckCircle2,
  Circle,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { apiRequest } from "@/utils/requestUtils"
import { toast } from "sonner"
import { ConstsOwnerType, type DomainAgentSoul, type DomainAgentSoulsResp, type DomainModel } from "@/api/Api"
import { getModelDisplayNameForModel } from "@/utils/common"
import { useCommonData } from "../data-provider"
import { useTranslation } from "react-i18next"

const NO_FALLBACK = "__none__"
const NEW_SOUL_ID = "__new__"
const PREVIEW_LENGTH = 120

export default function AgentSettings() {
  const { t } = useTranslation()
  const { models, loadingModels } = useCommonData()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [fallbackEnabled, setFallbackEnabled] = useState(false)
  const [fallbackModelId, setFallbackModelId] = useState("")

  const [souls, setSouls] = useState<DomainAgentSoul[]>([])
  const [maxLength, setMaxLength] = useState(0)
  const [defaultSystemPrompt, setDefaultSystemPrompt] = useState("")
  const [soulsLoading, setSoulsLoading] = useState(false)
  const [soulsBusyId, setSoulsBusyId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState("")
  const [editContent, setEditContent] = useState("")

  const privateModels = models.filter((model) => model.owner?.type === ConstsOwnerType.OwnerTypePrivate)

  const applySoulsResp = (data?: DomainAgentSoulsResp) => {
    setSouls(data?.souls || [])
    setMaxLength(data?.max_length || 0)
    setDefaultSystemPrompt(data?.default_system_prompt || "")
  }

  useEffect(() => {
    let active = true
    apiRequest("v1UsersAgentSettingsList", {}, [], (resp) => {
      if (!active) return
      if (resp.code === 0) {
        const data = resp.data
        setFallbackEnabled(Boolean(data?.fallback_enabled))
        setFallbackModelId(data?.fallback_model_id || "")
        setDefaultSystemPrompt(data?.default_system_prompt || "")
      } else {
        toast.error(t("consoleSettings.agent.toast.loadFailed", { message: resp.message }))
      }
      setLoading(false)
    }, () => {
      if (active) setLoading(false)
    })
    setSoulsLoading(true)
    apiRequest("v1UsersAgentSoulsList", {}, [], (resp) => {
      if (!active) return
      if (resp.code === 0) {
        applySoulsResp(resp.data)
      } else {
        toast.error(t("consoleSettings.agent.souls.toast.loadFailed", { message: resp.message }))
      }
      setSoulsLoading(false)
    }, () => {
      if (active) setSoulsLoading(false)
    })
    return () => {
      active = false
    }
  }, [t])

  const handleSave = () => {
    if (fallbackEnabled && !fallbackModelId) {
      toast.error(t("consoleSettings.agent.toast.fallbackRequired"))
      return
    }
    setSaving(true)
    apiRequest("v1UsersAgentSettingsUpdate", {
      fallback_enabled: fallbackEnabled,
      fallback_model_id: fallbackEnabled ? fallbackModelId : "",
    }, [], (resp) => {
      if (resp.code === 0) {
        const data = resp.data
        setFallbackEnabled(Boolean(data?.fallback_enabled))
        setFallbackModelId(data?.fallback_model_id || "")
        toast.success(t("consoleSettings.agent.toast.saveSuccess"))
      } else {
        toast.error(t("consoleSettings.agent.toast.saveFailed", { message: resp.message }))
      }
      setSaving(false)
    }, () => {
      setSaving(false)
    })
  }

  const handleActivate = (soul: DomainAgentSoul) => {
    if (!soul.id || soul.is_default) return
    setSoulsBusyId(soul.id)
    apiRequest("v1UsersAgentSoulsActivate", {}, [soul.id], (resp) => {
      if (resp.code === 0) {
        applySoulsResp(resp.data)
        toast.success(t("consoleSettings.agent.souls.toast.activateSuccess"))
      } else {
        toast.error(t("consoleSettings.agent.souls.toast.activateFailed", { message: resp.message }))
      }
      setSoulsBusyId(null)
    }, () => {
      setSoulsBusyId(null)
    })
  }

  const handleStartEdit = (soul: DomainAgentSoul) => {
    setEditingId(soul.id || null)
    setEditName(soul.name || "")
    setEditContent(soul.content || "")
  }

  const handleStartAdd = () => {
    setEditingId(NEW_SOUL_ID)
    setEditName("")
    setEditContent("")
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditName("")
    setEditContent("")
  }

  const handleSaveEdit = () => {
    if (!editName.trim()) {
      toast.error(t("consoleSettings.agent.souls.toast.nameRequired"))
      return
    }
    const isNew = editingId === NEW_SOUL_ID
    setSoulsBusyId(editingId)
    const req = { name: editName.trim(), content: editContent }
    const done = (resp: DomainAgentSoulsResp | undefined) => {
      applySoulsResp(resp)
      toast.success(
        isNew
          ? t("consoleSettings.agent.souls.toast.createSuccess")
          : t("consoleSettings.agent.souls.toast.updateSuccess"),
      )
      handleCancelEdit()
      setSoulsBusyId(null)
    }
    const fail = (message: string) => {
      toast.error(
        isNew
          ? t("consoleSettings.agent.souls.toast.createFailed", { message })
          : t("consoleSettings.agent.souls.toast.updateFailed", { message }),
      )
      setSoulsBusyId(null)
    }
    apiRequest(
      isNew ? "v1UsersAgentSoulsCreate" : "v1UsersAgentSoulsUpdate",
      req,
      isNew ? [] : [editingId as string],
      (resp) => {
        if (resp.code === 0) {
          done(resp.data)
        } else {
          fail(resp.message)
        }
      },
      (error) => {
        fail(error.message)
      },
    )
  }

  const handleDelete = (soul: DomainAgentSoul) => {
    if (!soul.id) return
    const name = soul.name || t("consoleSettings.agent.souls.untitled")
    if (!window.confirm(t("consoleSettings.agent.souls.confirmDelete", { name }))) {
      return
    }
    setSoulsBusyId(soul.id)
    apiRequest("v1UsersAgentSoulsDelete", {}, [soul.id], (resp) => {
      if (resp.code === 0) {
        applySoulsResp(resp.data)
        toast.success(t("consoleSettings.agent.souls.toast.deleteSuccess"))
      } else {
        toast.error(t("consoleSettings.agent.souls.toast.deleteFailed", { message: resp.message }))
      }
      setSoulsBusyId(null)
    }, () => {
      setSoulsBusyId(null)
    })
  }

  const modelLabel = (model: DomainModel) => (
    getModelDisplayNameForModel(model) || t("consoleSettings.models.fallback.unknownModel")
  )

  const previewText = (content: string) => {
    const text = content.trim()
    if (!text) return ""
    return text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH)}…` : text
  }

  const renderSoulRow = (soul: DomainAgentSoul) => {
    const id = soul.id || ""
    const isEditing = editingId === id
    const isBusy = soulsBusyId === id
    const isSystem = Boolean(soul.is_system)

    if (isEditing) {
      return (
        <div key={id} className="flex flex-col gap-3 rounded-md border p-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("consoleSettings.agent.souls.nameLabel")}
            </span>
            <Input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder={t("consoleSettings.agent.souls.namePlaceholder")}
              maxLength={100}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("consoleSettings.agent.souls.contentLabel")}
            </span>
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              placeholder={t("consoleSettings.agent.souls.contentPlaceholder")}
              className="min-h-40"
              maxLength={maxLength > 0 ? maxLength : undefined}
            />
            {maxLength > 0 && (
              <span className="self-end text-xs text-muted-foreground">
                {t("consoleSettings.agent.souls.charCount", {
                  current: editContent.length,
                  max: maxLength,
                })}
              </span>
            )}
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancelEdit}
              disabled={isBusy}
            >
              <X />
              {t("consoleSettings.agent.souls.cancel")}
            </Button>
            <Button type="button" size="sm" onClick={handleSaveEdit} disabled={isBusy}>
              {isBusy ? <Spinner /> : <Check />}
              {t("consoleSettings.agent.souls.save")}
            </Button>
          </div>
        </div>
      )
    }

    return (
      <div
        key={id}
        className="flex items-start gap-3 rounded-md border p-3 transition-colors hover:border-primary/50"
      >
        <button
          type="button"
          onClick={() => handleActivate(soul)}
          disabled={isBusy || Boolean(soul.is_default)}
          aria-label={t("consoleSettings.agent.souls.activate")}
          className="mt-0.5 shrink-0 text-muted-foreground transition-colors hover:text-primary disabled:opacity-50 disabled:hover:text-muted-foreground"
        >
          {soul.is_default ? (
            <CheckCircle2 className="size-5 text-primary" />
          ) : (
            <Circle className="size-5" />
          )}
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-medium">
              {soul.name || t("consoleSettings.agent.souls.untitled")}
            </span>
            {isSystem && (
              <Badge variant="secondary">{t("consoleSettings.agent.souls.builtIn")}</Badge>
            )}
            {soul.is_default && (
              <Badge variant="outline">{t("consoleSettings.agent.souls.active")}</Badge>
            )}
          </div>
          {previewText(soul.content || "") ? (
            <p className="line-clamp-2 text-xs text-muted-foreground">
              {previewText(soul.content || "")}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {t("consoleSettings.agent.souls.contentEmpty")}
            </p>
          )}
          {isSystem && (
            <p className="text-xs text-muted-foreground">
              {t("consoleSettings.agent.souls.systemProtected")}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {!isSystem && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => handleStartEdit(soul)}
                disabled={isBusy}
                aria-label={t("consoleSettings.agent.souls.edit")}
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-destructive hover:text-destructive"
                onClick={() => handleDelete(soul)}
                disabled={isBusy}
                aria-label={t("consoleSettings.agent.souls.delete")}
              >
                <Trash2 className="size-4" />
              </Button>
            </>
          )}
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner className="size-6" />
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-start justify-between gap-4 pb-4">
        <div>
          <div className="flex items-center gap-2 font-semibold leading-none">
            <Sparkles />
            {t("consoleSettings.agent.title")}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("consoleSettings.agent.description")}
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? t("consoleSettings.agent.saving") : t("consoleSettings.agent.save")}
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pr-1">
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel>{t("consoleSettings.agent.fallback.title")}</FieldLabel>
            <FieldDescription>
              {t("consoleSettings.agent.fallback.description")}
            </FieldDescription>
          </FieldContent>
          <Switch
            checked={fallbackEnabled}
            onCheckedChange={setFallbackEnabled}
            aria-label={t("consoleSettings.agent.fallback.title")}
          />
        </Field>

        <Field>
          <FieldLabel>{t("consoleSettings.agent.fallback.modelLabel")}</FieldLabel>
          <FieldContent>
            <Select
              value={fallbackModelId || NO_FALLBACK}
              onValueChange={(value) => setFallbackModelId(value === NO_FALLBACK ? "" : value)}
              disabled={!fallbackEnabled || loadingModels}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("consoleSettings.agent.fallback.modelPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_FALLBACK}>
                  {t("consoleSettings.agent.fallback.none")}
                </SelectItem>
                {privateModels.map((model) => (
                  <SelectItem key={model.id} value={model.id || ""} disabled={!model.id}>
                    {modelLabel(model)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldContent>
          <FieldDescription>
            {t("consoleSettings.agent.fallback.modelDescription")}
          </FieldDescription>
        </Field>

        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-sm font-semibold">
                {t("consoleSettings.agent.souls.title")}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("consoleSettings.agent.souls.description")}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleStartAdd}
              disabled={editingId !== null}
            >
              <Plus />
              {t("consoleSettings.agent.souls.add")}
            </Button>
          </div>

          <div className="flex flex-col gap-2">
            {soulsLoading && souls.length === 0 ? (
              <div className="flex items-center justify-center border border-dashed p-6">
                <Spinner className="size-5" />
              </div>
            ) : (
              <>
                {editingId === NEW_SOUL_ID &&
                  renderSoulRow({
                    id: NEW_SOUL_ID,
                    name: editName,
                    content: editContent,
                    is_system: false,
                    is_default: false,
                  })}
                {souls.length === 0 && editingId !== NEW_SOUL_ID ? (
                  <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                    {t("consoleSettings.agent.souls.empty")}
                  </p>
                ) : (
                  souls.map((soul) => renderSoulRow(soul))
                )}
              </>
            )}
          </div>

          {maxLength > 0 && (
            <p className="text-xs text-muted-foreground">
              {t("consoleSettings.agent.souls.maxLengthHint", { max: maxLength })}
            </p>
          )}
        </div>

        {defaultSystemPrompt && (
          <Field>
            <FieldLabel>{t("consoleSettings.agent.souls.defaultPromptTitle")}</FieldLabel>
            <FieldContent>
              <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
                {defaultSystemPrompt}
              </pre>
            </FieldContent>
          </Field>
        )}
      </div>
    </div>
  )
}
