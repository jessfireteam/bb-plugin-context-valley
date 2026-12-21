# Context Valley

Watch a mountain lake grow into a neon harbor as a BB thread fills its context window.

![Context Valley at dusk behind a BB conversation](screenshots/thread.jpg)

## Install

In BB 0.52 or later, search for **Context Valley** in the plugin marketplace. You can also install the tagged release from GitHub.

```sh
bb plugin install git:https://github.com/jessfireteam/bb-plugin-context-valley.git@v0.1.0
```

Open a conversation and select **Context Valley** in the header. On narrow screens, look in the three-dot menu. Press **Play all** to see the eight paintings, use the arrow keys to preview a scene, or press Escape to close the gallery. The live background follows the provider’s reported usage throughout.

![First light in the gallery](screenshots/first-light.jpg)
![A million windows in the gallery](screenshots/skyline.jpg)

## Settings

Under **Settings → Plugins → Context Valley**, adjust landscape intensity (0–100, default 78) or switch off ambient motion. Zero hides the landscape. The plugin respects reduced motion preferences. To disable it entirely, run `bb plugin disable context-valley`.

## Context and privacy

The scene changes at 12%, 24%, 38%, 52%, 65%, 78% and 90% of the reported context window. Usage can be estimated or change when you switch models. If no usage is available, the thread starts at sunrise. The indicator describes the active thread, not a subscription allowance.

BB supplies usage totals and compaction events. Context Valley checks visible active threads every 12 seconds and refreshes on status changes, reconnection and return. A compaction flips the view and adds a distant skyline. The count is capped at the latest 100 events. The plugin reads no messages and saves no conversation history.

The eight original landscapes were created with OpenAI image generation. BB serves them from your installation. The client fetches individual paintings on demand. No external image service runs when you use this plugin.

## Development

Use Node 24 and the BB CLI. The repo includes the finished WebP files and their thumbnail index. Keep the webp directory beside the plugin source.

```sh
npm ci --ignore-scripts
npm test
npm run build
npm ci --prefix verify --ignore-scripts
npm run test:ui
```

The UI test loads the compiled app with simulated BB readings and split panes. For a visual check, install the local folder in a development BB instance with `bb plugin install .`. Check the thread header, gallery, reduced motion and side panel at wide and narrow widths. The plugin uses experimental header slots and BB’s thread layout attributes.
