# @scripts-pulse/vue

Vue 3 components and composables for [Scripts Pulse](https://github.com/vagrand/scripts-pulse).

```ts
import { PulsePlugin } from '@scripts-pulse/vue';
app.use(PulsePlugin, { baseUrl: 'https://pulse.example.com', getToken, theme: 'auto' });
```

```vue
<ProcessesPage />
<ProcessProgress :process-id="id" show-children />
```

Composables: `useProcess(id)`, `useActiveProcesses()`. Options, theming and colours: https://github.com/vagrand/scripts-pulse-frontend#configuration
