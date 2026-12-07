const STORAGE_KEY = "monkeycode:signed-out"

/** Remember that a protected request was rejected so the welcome page can explain why. */
export function markSignedOut() {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, "1")
  } catch {
    // Ignore storage failures; the redirect still happens, just without the notice.
  }
}

/** True while a rejected request is waiting to be explained to the user. */
export function hasSignedOutNotice(): boolean {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === "1"
  } catch {
    return false
  }
}

/** Forget the pending notice once it has been shown. */
export function clearSignedOutNotice() {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage failures.
  }
}

/**
 * A protected request was rejected on a console page: send the user to the
 * welcome page, where the notice explains that sign-in lives in Settings.
 */
export function handleUnauthorized() {
  const path = window.location.pathname
  if (!path.includes("/console") && !path.includes("/manager")) {
    return
  }
  markSignedOut()
  window.location.href = "/"
}
