<script lang="ts">
  import Base64Tool from './Base64Tool.svelte'
  import JsonTool from './JsonTool.svelte'
  import QrReader from './QrReader.svelte'
  import QrGenerator from './QrGenerator.svelte'
  import type { InternalToolId } from './tools'

  let {
    id,
    onSelectTool,
  }: {
    id: InternalToolId
    onSelectTool: (id: InternalToolId) => void
  } = $props()
</script>

{#key id}
  {#if id === 'base64.encode' || id === 'base64.decode'}
    <Base64Tool
      mode={id === 'base64.encode' ? 'encode' : 'decode'}
      onSwitchMode={() =>
        onSelectTool(id === 'base64.encode' ? 'base64.decode' : 'base64.encode')}
    />
  {:else if id === 'json.format' || id === 'json.viewer'}
    <JsonTool
      mode={id === 'json.format' ? 'format' : 'viewer'}
      onSwitchMode={() =>
        onSelectTool(id === 'json.format' ? 'json.viewer' : 'json.format')}
    />
  {:else if id === 'qrcode.generate'}
    <QrGenerator />
  {:else}
    <QrReader />
  {/if}
{/key}
