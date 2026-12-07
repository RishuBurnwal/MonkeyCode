import { useEffect, useState } from "react"
import { Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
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
import { ConstsOwnerType, type DomainModel } from "@/api/Api"
import { getModelDisplayNameForModel } from "@/utils/common"
import { useCommonData } from "../data-provider"
import { useTranslation } from "react-i18next"

const NO_FALLBACK = "__none__"

export default function AgentSettings() {
  const { t } = useTranslation()
  const { models, loadingModels } = useCommonData()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [fallbackEnabled, setFallbackEnabled] = useState(false)
  const [fallbackModelId, setFallbackModelId] = useState("")
  const [systemPrompt, setSystemPrompt] = useState("")
  const [defaultSystemPrompt, setDefaultSystemPrompt] = useState("")

  const privateModels = models.filter((model) => model.owner?.type === ConstsOwnerType.OwnerTypePrivate)

  useEffect(() => {
    let active = true
    apiRequest("v1UsersAgentSettingsList", {}, [], (resp) => {
      if (!active) return
      if (resp.code === 0) {
        const data = resp.data
        setFallbackEnabled(Boolean(data?.fallback_enabled))
        setFallbackModelId(data?.fallback_model_id || "")
        setSystemPrompt(data?.system_prompt || "")
        setDefaultSystemPrompt(data?.default_system_prompt || "")
      } else {
        toast.error(t("consoleSettings.agent.toast.loadFailed", { message: resp.message }))
      }
      setLoading(false)
    }, () => {
      if (active) setLoading(false)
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
      system_prompt: systemPrompt,
    }, [], (resp) => {
      if (resp.code === 0) {
        const data = resp.data
        setFallbackEnabled(Boolean(data?.fallback_enabled))
        setFallbackModelId(data?.fallback_model_id || "")
        setSystemPrompt(data?.system_prompt || "")
        toast.success(t("consoleSettings.agent.toast.saveSuccess"))
      } else {
        toast.error(t("consoleSettings.agent.toast.saveFailed", { message: resp.message }))
      }
      setSaving(false)
    }, () => {
      setSaving(false)
    })
  }

  const modelLabel = (model: DomainModel) => (
    getModelDisplayNameForModel(model) || t("consoleSettings.models.fallback.unknownModel")
  )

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

        <Field>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel>{t("consoleSettings.agent.prompt.title")}</FieldLabel>
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0"
              onClick={() => setSystemPrompt("")}
            >
              {t("consoleSettings.agent.prompt.reset")}
            </Button>
          </div>
          <FieldContent>
            <Textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder={t("consoleSettings.agent.prompt.placeholder")}
              className="min-h-48 max-h-96"
            />
          </FieldContent>
          <FieldDescription>
            {t("consoleSettings.agent.prompt.description")}
          </FieldDescription>
        </Field>

        {defaultSystemPrompt && (
          <Field>
            <FieldLabel>{t("consoleSettings.agent.prompt.defaultTitle")}</FieldLabel>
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