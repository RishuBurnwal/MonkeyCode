import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import ts from "typescript"

const dialogSource = readFileSync(
  new URL("../src/components/console/task/create-default-task-dialog.tsx", import.meta.url),
  "utf8",
)

const selectionSource = readFileSync(
  new URL("../src/components/console/task/task-model-selection.ts", import.meta.url),
  "utf8",
)
const selectionModule = await import(
  `data:text/javascript,${encodeURIComponent(ts.transpileModule(selectionSource, {
    compilerOptions: { module: ts.ModuleKind.ESNext },
  }).outputText)}`
)
const { resolveTaskModelSelection } = selectionModule

test("Sidebar startup task popup retains selection after user selects a model", () => {
  assert.match(dialogSource, /const modelTouchedRef = useRef\(false\)/)
  assert.match(
    dialogSource,
    /const handleModelChange = \(modelId: string\) => \{[\s\S]*?modelTouchedRef\.current = true[\s\S]*?setSelectedModelId\(modelId\)[\s\S]*?\}/,
  )
  assert.match(
    dialogSource,
    /setSelectedModelId\(\(currentModelId\) => resolveTaskModelSelection\(\{/,
  )
  assert.match(dialogSource, /setSelectedModelId=\{handleModelChange\}/)
})

test("Enforce true selection retention rules when model data is refreshed", () => {
  const initialModelId = resolveTaskModelSelection({
    availableModelIds: ["default", "custom"],
    currentModelId: "",
    preferredModelId: "default",
    touched: false,
  })
  assert.equal(initialModelId, "default")

  const selectedModelId = resolveTaskModelSelection({
    availableModelIds: ["new-default", "custom"],
    currentModelId: "custom",
    preferredModelId: "new-default",
    touched: true,
  })
  assert.equal(selectedModelId, "custom")
})

test("The model selected by the user is required to be reselected after it expires.", () => {
  const selectedModelId = resolveTaskModelSelection({
    availableModelIds: ["new-default"],
    currentModelId: "custom",
    preferredModelId: "new-default",
    touched: true,
  })

  assert.equal(selectedModelId, "")
  assert.match(
    dialogSource,
    /!selectedModelId[\s\S]*?\|\| !selectedModel[\s\S]*?\|\| !canUseModelBySubscription\(selectedModel, subscription\)/,
  )
})

test("Remain empty if the model list is temporarily unavailable or the user has not completed selection", () => {
  assert.equal(resolveTaskModelSelection({
    availableModelIds: [],
    currentModelId: "custom",
    preferredModelId: "",
    touched: true,
  }), "")
  assert.equal(resolveTaskModelSelection({
    availableModelIds: ["default"],
    currentModelId: "",
    preferredModelId: "default",
    touched: true,
  }), "")
})

test("Reset the model operation status when the sidebar startup task pop-up window is closed", () => {
  assert.match(
    dialogSource,
    /if \(!open\) \{[\s\S]*?modelTouchedRef\.current = false[\s\S]*?setSelectedModelId\(""\)/,
  )
})

test("The sidebar launches the task pop-up window to submit the model last selected by the user.", () => {
  assert.match(dialogSource, /model_id: selectedModelId/)
})
