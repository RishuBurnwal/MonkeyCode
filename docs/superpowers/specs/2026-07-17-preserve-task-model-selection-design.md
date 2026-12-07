# Start task model selection to keep the design

## Background

The sidebar "Start Task" popup centralizes defaults for models, hosts, and images into `setDefaultConfig`. While the pop-up window is open, subscription, model, host or image data updates will rebuild the callback and execute the default configuration again, overwriting the model manually selected by the user.

## Target

- After the pop-up window opens, the package recommendation model is initialized when the model and subscription data are available.
- After a user manually selects a valid model, subscription, model, host, or image refresh continues to retain that selection.
- After the model selected by the user is deleted or the subscription permission expires, the selection is cleared and the user is asked to select again.
- Clear the user selection mark after the pop-up window is closed, so that the default model can be re-initialized the next time it is opened.
- The creation request continues to submit the current `selectedModelId`, and the backend interface and persistence logic remain unchanged.

## Solution

Add `modelTouchedRef` to `CreateDefaultTaskDialog` to split the model initialization from the host and mirror default configuration:

1. The change callback of `ModelSelect` first marks that the user has operated, and then updates `selectedModelId`.
2. The model initialization effect calls `selectPreferredTaskModel` when the pop-up window is opened and the model list is available, and the current selection state is parsed through pure functions.
3. Synchronize package recommended models when the user has not yet operated; keep the user's selection if it is still valid; clear the selection when the model is deleted or the permission expires.
4. The host and image continue to be initialized according to the pop-up window status and data update, but the model status is no longer written.
5. Reset `modelTouchedRef` and model status when the pop-up window is closed.

This solution follows the existing mode of the Issue task pop-up window, is compatible with the scenario where the pop-up window is opened earlier than the asynchronous model data, and can also prevent the 30-second subscription refresh from overwriting the user's selection.

## Verify

- Behavioral tests execute production state functions to confirm default initialization, refresh retention, and invalidation rules.
- Contract testing confirms user touched flags, state function wiring, and shutdown reset logic.
- Contract test confirms create request submitted `selectedModelId`.
- Run front-end specific tests, `pnpm lint` and `pnpm run build:online`.
- SaaS manual acceptance: Select a non-recommended model and wait more than 30 seconds to confirm that the selection is consistent with the final task model.