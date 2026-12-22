# Scripts Pulse – front-end components

Website, documentation and live demo: [scriptpulse.net](https://scriptpulse.net)

Drop-in components for the [Scripts Pulse](https://github.com/vagrand/scripts-pulse) (Progress Watcher) service. One repository, one UI, three ways to use it:

| Package | For | What you get |
| --- | --- | --- |
| `@scripts-pulse/vanilla` | plain JS, any framework | `<pulse-processes-page>` and `<pulse-process-progress>` web components, plus a single-file `<script>` build |
| `@scripts-pulse/react` | React 17+ | `<ProcessesPage>`, `<ProcessProgress>`, `useProcess`, `useActiveProcesses` |
| `@scripts-pulse/vue` | Vue 3 | `<ProcessesPage>`, `<ProcessProgress>`, `useProcess`, `useActiveProcesses`, `PulsePlugin` |
| `@scripts-pulse/core` | custom UI | typed HTTP client, auto-reconnecting websocket, stores and the page state machine — no DOM, no framework |

The UI is written once, as web components with a shadow root; the React and Vue packages are thin wrappers around them, so all three look and behave the same.

- **Full page** — "Active" tab with live process trees (websocket), "History" tab with label search, status and date filters, sorting and expandable subprocesses.
- **Single process** — a live progress bar for one process, to place anywhere.

## Authentication

The components call the service with a **read token** (created with `POST /api/v1/admin/read-tokens` on the service). Pass it as a string or, better, as a function that fetches it from your backend, so it is never baked into the bundle:

```js
getToken: () => fetch('/my-backend/pulse-token').then((r) => r.text())
```

The websocket uses a one-time ticket by default, so the token never appears in a URL (`socketAuth: 'token'` switches to `/ws?token=`). Add your page origin to `CORS_ORIGIN` on the service.

## Plain JS

```html
<script src="https://unpkg.com/@scripts-pulse/vanilla/dist/scripts-pulse.global.js"></script>
<script>
  ScriptsPulse.configurePulse({ baseUrl: 'https://pulse.example.com', getToken: 'READ_TOKEN' });
</script>

<pulse-processes-page></pulse-processes-page>
<pulse-process-progress process-id="10000000-0000-0000-0000-000000000001"></pulse-process-progress>
```

With a bundler: `import '@scripts-pulse/vanilla'` registers the elements. Per-element settings go through the `config` property or attributes (`base-url`, `token`, `theme`, `locale`, `process-id`, `show-children`, `show-labels`, `show-percent`, `show-status`, `show-action`, `title-text`). The progress element dispatches `pulse-change` and `pulse-error`.

## React

```tsx
import { PulseProvider, ProcessesPage, ProcessProgress } from '@scripts-pulse/react';

<PulseProvider config={{ baseUrl: 'https://pulse.example.com', getToken, theme: 'auto' }}>
  <ProcessesPage scope={[{ name: 'company', value: '42' }]} />
  <ProcessProgress processId={id} showChildren onChange={(p) => console.log(p.progress)} />
</PulseProvider>
```

Headless: `const { process, loading, errorStatus } = useProcess(id)` and `const { processes } = useActiveProcesses()`.

## Vue 3

```ts
import { PulsePlugin } from '@scripts-pulse/vue';
app.use(PulsePlugin, { baseUrl: 'https://pulse.example.com', getToken, theme: 'auto' });
```

```vue
<ProcessesPage :scope="[{ name: 'company', value: '42' }]" />
<ProcessProgress :process-id="id" show-children @change="onChange" />
```

Tell Vue that `pulse-*` tags are custom elements (`compilerOptions.isCustomElement`) only if you use the tags directly in templates. Headless: `useProcess(id)` and `useActiveProcesses()` return refs.

## Configuration

Every option is available as a component prop / `config` field / `configurePulse` default (later wins: defaults < plugin or provider < props).

| Option | Meaning |
| --- | --- |
| `baseUrl`, `getToken` | service URL and read token (string or function) |
| `socketAuth` | `ticket` (default) or `token` |
| `client` | a ready `createClient(...)` instance instead of the two above |
| `theme` | `light` (default), `dark`, `auto` (follows the OS) |
| `locale`, `messages` | built-in `en` / `ru`; override any text with `messages` |
| `statusText` | rename statuses, e.g. `{ in_progress: 'Running' }` |
| `formatTime` | custom date formatting |
| `scope` | fixed labels: only processes carrying all of them are shown (multi-tenant pages) |
| `tabs`, `initialTab`, `historyLimit`, `title` | full-page layout (`title: false` hides the heading) |
| `showLabels`, `showPercent`, `showStatus`, `showAction` | toggle parts of a node |
| `css` | extra CSS injected into the shadow root |

## Styling and colours

Everything visual is a CSS custom property, so you can restyle from the outside without touching the components:

```css
pulse-processes-page {
  --pulse-color-accent: #7c3aed;
  --pulse-color-done: #059669;
  --pulse-color-error: #e11d48;
  --pulse-radius: 2px;
  --pulse-bar-height: 12px;
  --pulse-font-family: 'Inter', sans-serif;
}
```

| Group | Variables |
| --- | --- |
| Surface | `--pulse-color-bg`, `-surface`, `-border`, `-text`, `-text-muted`, `-hover`, `-header-bg` |
| Accent | `--pulse-color-accent`, `-accent-text` |
| Statuses | `--pulse-color-pending`, `-progress`, `-done`, `-error`, `-child-error`, `-auto`, `-track` |
| Labels | `--pulse-color-chip-bg`, `-chip-text`, `-chip-active-bg`, `-chip-active-text` |
| Alerts | `--pulse-color-alert-bg`, `-alert-text` |
| Shape and type | `--pulse-radius`, `--pulse-radius-sm`, `--pulse-gap`, `--pulse-padding`, `--pulse-bar-height`, `--pulse-shadow`, `--pulse-font-family`, `--pulse-font-size` |

The dark palette is built from the same variables, so overriding one in `:host([theme='dark'])` (or via `css`) works too. Parts for `::part()` styling: `page`, `title`, `tabs`, `tab`, `toolbar`, `input`, `chips`, `chip`, `card`, `node`, `node-title`, `badge`, `bar`, `bar-fill`, `percent`, `action`, `table`, `row`, `empty`, `alert`.

## Develop

```bash
npm install
npm run typecheck
npm test
npm run build        # core → vanilla → react → vue (order matters)
```

`examples/vanilla/index.html` is a runnable plain-JS page (open it after `npm run build`).

## Layout

```
packages/core      client, live socket, stores, page controller (no DOM)
packages/vanilla   web components, styles, <script> bundle
packages/react     wrappers and hooks
packages/vue       wrappers and composables
```

## License

[MIT](LICENSE)
