#!/usr/bin/env node
/**
 */
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const src = path.join(root, "..", "frontend", "dist")
const dest = path.join(root, "web-dist")

if (!existsSync(path.join(src, "index.html"))) {
  console.error("[sync-web-dist] missing ../frontend/dist/index.html, run: pnpm electron:build:dist first")
  process.exit(1)
}

rmSync(dest, { recursive: true, force: true })
mkdirSync(dest, { recursive: true })
cpSync(src, dest, { recursive: true })
console.log(`[sync-web-dist] synced ${src} -> ${dest}`)
