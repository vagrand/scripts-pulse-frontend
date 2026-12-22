# @scripts-pulse/core

Framework-agnostic building blocks for [Scripts Pulse](https://github.com/vagrand/scripts-pulse): a typed HTTP client, an auto-reconnecting websocket, live stores for one process or the list of active processes, and the state machine of the full processes page. No DOM, no framework.

```ts
import { createClient, createProcessStore } from '@scripts-pulse/core';

const client = createClient({ baseUrl: 'https://pulse.example.com', getToken: () => myReadToken });
const store = createProcessStore(client, processId);
store.subscribe(() => console.log(store.getState().process?.progress));
```

Ready-made UI: [`@scripts-pulse/vanilla`](https://www.npmjs.com/package/@scripts-pulse/vanilla), [`@scripts-pulse/react`](https://www.npmjs.com/package/@scripts-pulse/react), [`@scripts-pulse/vue`](https://www.npmjs.com/package/@scripts-pulse/vue). Full documentation: https://github.com/vagrand/scripts-pulse-frontend
