# @scripts-pulse/vanilla

Web components for [Scripts Pulse](https://github.com/vagrand/scripts-pulse): `<pulse-processes-page>` (Active / History tabs, filters, process trees) and `<pulse-process-progress process-id="…">` (live progress of one process). Works in any page or framework; fully themeable with CSS variables.

```html
<script src="https://unpkg.com/@scripts-pulse/vanilla/dist/scripts-pulse.global.js"></script>
<script>
  ScriptsPulse.configurePulse({ baseUrl: 'https://pulse.example.com', getToken: 'READ_TOKEN' });
</script>
<pulse-processes-page></pulse-processes-page>
<pulse-process-progress process-id="10000000-0000-0000-0000-000000000001"></pulse-process-progress>
```

With a bundler: `import '@scripts-pulse/vanilla'`. Options, theming and colours: https://github.com/vagrand/scripts-pulse-frontend#configuration
