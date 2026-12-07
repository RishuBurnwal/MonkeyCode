import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { IconInfoCircle, IconX } from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import { clearSignedOutNotice, hasSignedOutNotice } from "@/lib/signed-out-notice"

export function SignedOutNotice() {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(hasSignedOutNotice)

  useEffect(() => {
    clearSignedOutNotice()
  }, [])

  if (!visible) {
    return null
  }

  return (
    <div className="fixed inset-x-0 top-24 z-[60] flex justify-center px-4 sm:top-28">
      <div
        role="status"
        className="flex w-full max-w-[720px] items-start gap-3 rounded-xl border border-[#7cf29c]/30 bg-[#0d1210] p-4 text-sm text-[#c9d6cc] shadow-[0_18px_48px_rgba(0,0,0,0.45)]"
      >
        <IconInfoCircle className="mt-0.5 size-5 shrink-0 text-[#7cf29c]" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-[#e8efe9]">{t("welcomeShell.signedOut.title")}</p>
          <p className="mt-1 leading-6 text-[#7a8c80]">{t("welcomeShell.signedOut.description")}</p>
        </div>
        <Button size="sm" className="shrink-0" asChild>
          <Link to="/console">{t("welcomeShell.signedOut.openConsole")}</Link>
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          className="shrink-0 text-[#7a8c80] hover:text-[#e8efe9]"
          aria-label={t("welcomeShell.signedOut.dismiss")}
          onClick={() => setVisible(false)}
        >
          <IconX className="size-4" />
        </Button>
      </div>
    </div>
  )
}
