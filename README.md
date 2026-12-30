# Context Valley

A farmhouse by a mountain lake grows into a harbor city. By the time your thread fills its context window, the last ship is ready to leave Earth.

![Context Valley at dusk behind a BB conversation](screenshots/thread.jpg)

## Install

In BB 0.52 or later, search for **Context Valley** in the [BB Marketplace](https://getbb.app/marketplace/context-valley). You can also install this release directly from GitHub.

```sh
bb plugin install git:https://github.com/jessfireteam/bb-plugin-context-valley.git@v0.5.2
```

Open a conversation and select **Context Valley** in the header. On narrow screens, look in the three-dot menu. Press **Play all** to see all twenty paintings, use the arrow keys to preview a scene, or press Escape to close the gallery. The live background follows the provider’s reported usage throughout.

![First light in the gallery](screenshots/first-light.jpg)
![A million windows in the gallery](screenshots/skyline.jpg)
![Last boarding in the gallery](screenshots/last-boarding.jpg)

## Little people

A small cast walks along the top of the message box. Each of the twenty scenes has its own: farmhands and animals at the start, dock workers and commuters as the city grows, and the last passengers at boarding. More of them turn up as you get close to your provider's five-hour usage limit, so a crowded message box means you are running low.

![Little people walking along the message box](screenshots/people.jpg)

The air over the painting changes too. Drifting motes give way to haze, then ash, then rain, then sparks near launch, and dust settles over the empty lakebed. It thickens between scene changes.

If the [Vibe Therapy](https://getbb.app/marketplace/vibe-therapy) plugin is installed, its Valley Party scene borrows the painting and cast from the thread you last focused. Only the picture and the sprites are shared, never conversation text.

## Settings

Under **Settings → Plugins → Context Valley**:

- **Landscape at the edges**, 0 to 100, default 78. Zero hides the landscape.
- **Background motion**: drifting air, birds and lights on the painting.
- **Little people walking on the message box**.
- **More people as your five-hour limit gets close**.

The plugin respects reduced motion preferences. To disable it entirely, run `bb plugin disable context-valley`.

## Context and privacy

Each five percentage points adds a scene through 70%. Skyways appear at 76%, the future city at 82%, and the launch yard at 88%. Last boarding lasts from 94% through exactly 100%. Only usage above the window reveals the abandoned lakebed. Providers that compact earlier may skip it. You can always preview it in the gallery. Usage can be estimated or change when you switch models. If no usage is available, the thread starts at First light. The indicator describes the active thread, not a subscription allowance.

The hotel stays on the left and the ferry terminal stays on the right in every thread and in the gallery. After compaction, the scene follows the new reading, the colors shift slightly and a distant skyline appears in early scenes.

BB supplies usage totals, compaction events and, for the crowd, how much of the provider's five-hour limit is used. Context Valley checks visible active threads every 12 seconds and refreshes on status changes, reconnection and return. The count is capped at the latest 100 events. The plugin reads no messages and saves no conversation history.

The twenty original landscapes were created with OpenAI image generation. BB serves them from your installation. The client fetches individual paintings on demand. No external image service runs when you use this plugin.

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
