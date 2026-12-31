<script lang="ts">
  import Base64Tool from './Base64Tool.svelte'
  import JsonTool from './JsonTool.svelte'
  import QrReader from './QrReader.svelte'
  import QrGenerator from './QrGenerator.svelte'
  import type { InternalToolId } from './tools'

  let pdfToolModule: Promise<{ default: typeof import('./PdfTool.svelte').default }> | null =
    null

  function loadPdfTool() {
    if (!pdfToolModule) {
      pdfToolModule = import('./PdfTool.svelte').catch((error: unknown) => {
        pdfToolModule = null
        throw error
      })
    }
    return pdfToolModule
  }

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
  {:else if id === 'json'}
    <JsonTool />
  {:else if id === 'qrcode.generate'}
    <QrGenerator />
  {:else if id === 'pdf.unlock' || id === 'pdf.protect'}
    {#await loadPdfTool()}
      <div
        class="flex min-h-[16rem] items-center justify-center rounded-2xl border border-line bg-surface p-6 text-sm text-muted"
      >
        Carregando ferramenta de PDF...
      </div>
    {:then { default: PdfTool }}
      <PdfTool
        mode={id === 'pdf.unlock' ? 'unlock' : 'protect'}
        onSwitchMode={() =>
          onSelectTool(id === 'pdf.unlock' ? 'pdf.protect' : 'pdf.unlock')}
      />
    {:catch}
      <div
        class="rounded-2xl border border-rose-400/30 bg-rose-500/5 p-5 text-sm text-muted"
        role="alert"
      >
        Não foi possível carregar a ferramenta de PDF. Verifique sua conexão e
        recarregue a página.
      </div>
    {/await}
  {:else}
    <QrReader />
  {/if}
{/key}
