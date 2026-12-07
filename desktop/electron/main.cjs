const { app, BrowserWindow, shell, dialog, Menu } = require("electron")
const fs = require("fs")
const path = require("path")

const isDev = !app.isPackaged
const DEFAULT_PROD_URL = "https://monkeycode-ai.com"
const ERR_ABORTED = -3
/** Desktop start path (relative to the site root); override with MONKEYCODE_DESKTOP_START_PATH */
const START_PATH = (process.env.MONKEYCODE_DESKTOP_START_PATH || "/console/").replace(/\/$/, "") || "/console"

function desktopEntryUrl(base) {
  const href = (base || "").trim() || DEFAULT_PROD_URL
  return new URL(`${START_PATH.startsWith("/") ? START_PATH : `/${START_PATH}`}`, href).href
}

/** Development / source run: the frontend build output is in repo frontend/dist; packaged app uses web-dist */
function localDistIndexHtml() {
  if (app.isPackaged) {
    return path.join(__dirname, "..", "web-dist", "index.html")
  }
  return path.join(__dirname, "..", "..", "frontend", "dist", "index.html")
}

/** Windows taskbar/window icon cannot be read from app.asar; pair this with asarUnpack in package.json */
function windowIconPath() {
  if (app.isPackaged) {
    const unpacked = path.join(process.resourcesPath, "app.asar.unpacked", "electron", "icon.png")
    if (fs.existsSync(unpacked)) return unpacked
  }
  const local = path.join(__dirname, "icon.png")
  return fs.existsSync(local) ? local : undefined
}

/** Avoid the window staying hidden forever if ready-to-show never fires (users think the app did not start) */
function ensureWindowVisible(win, ms = 2000) {
  const show = () => {
    if (!win.isDestroyed() && !win.isVisible()) win.show()
  }
  win.once("ready-to-show", show)
  win.webContents.once("did-finish-load", () => {
    if (!win.isDestroyed() && !win.isVisible()) show()
  })
  setTimeout(show, ms)
}

function isBenignLoadFailure(code, desc) {
  return code === ERR_ABORTED || desc === "ERR_ABORTED"
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    icon: windowIconPath(),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      // When loading the full web app, sandbox can break some site behavior; the desktop shell is safer without sandbox
      sandbox: false,
    },
  })

  ensureWindowVisible(win, 2000)

  win.webContents.on("did-fail-load", (_event, code, desc, url, isMainFrame) => {
    if (!isMainFrame) return
    if (isBenignLoadFailure(code, desc)) return
    if (!win.isDestroyed() && !win.isVisible()) win.show()
    if (isDev) return
    dialog.showErrorBox(
      "MonkeyCode",
      `Failed to load page (${code})\n${desc}\n\n${url}\n\nCheck your network or proxy; you can also set MONKEYCODE_DESKTOP_URL to a reachable address.`
    )
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: "deny" }
  })

  if (isDev) {
    const devBase = process.env.VITE_DEV_SERVER_URL || "http://localhost:11180"
    win.loadURL(desktopEntryUrl(devBase))
    win.webContents.openDevTools({ mode: "detach" })
  } else if (process.env.MONKEYCODE_LOAD_LOCAL_DIST === "1") {
    const indexHtml = localDistIndexHtml()
    if (!fs.existsSync(indexHtml)) {
      dialog.showErrorBox(
        "MonkeyCode",
        "Local frontend build not found. From the repo root, run: cd desktop && pnpm electron:build:dist (or pnpm electron:sync-web before packaging), or stop using MONKEYCODE_LOAD_LOCAL_DIST."
      )
      app.quit()
      return
    }
    win.loadFile(indexHtml)
  } else {
    const base = process.env.MONKEYCODE_DESKTOP_URL || DEFAULT_PROD_URL
    win.loadURL(desktopEntryUrl(base))
  }
}

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on("second-instance", () => {
    const w = BrowserWindow.getAllWindows()[0]
    if (w) {
      if (w.isMinimized()) w.restore()
      w.focus()
    }
  })

  app.whenReady().then(() => {
    // Windows / Linux: remove the top "File, Edit..." application menu bar
    if (process.platform !== "darwin") {
      Menu.setApplicationMenu(null)
    } else {
      const icon = windowIconPath()
      if (icon) app.dock.setIcon(icon)
    }
    createWindow()
  })
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit()
})

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
