# @scripts-pulse/react

React components and hooks for [Scripts Pulse](https://github.com/vagrand/scripts-pulse).

```tsx
import { PulseProvider, ProcessesPage, ProcessProgress } from '@scripts-pulse/react';

<PulseProvider config={{ baseUrl: 'https://pulse.example.com', getToken, theme: 'auto' }}>
  <ProcessesPage />
  <ProcessProgress processId={id} showChildren />
</PulseProvider>
```

Headless hooks: `useProcess(id)`, `useActiveProcesses()`. Options, theming and colours: https://github.com/vagrand/scripts-pulse-frontend#configuration
