<script lang="ts">
  import {
    buildJsonRows,
    collectContainerIds,
    formatJson,
    parseJson,
    type JsonIndent,
    type JsonKind,
    type JsonRow,
  } from './json'
  import Icon from './Icon.svelte'

  type JsonView = 'tree' | 'text'

  const sample = JSON.stringify(
    {
      nome: 'ForDev',
      gratuito: true,
      ferramentas: ['JSON', 'Base64', 'QR Code'],
      meta: {
        versao: 1,
        tags: ['desenvolvedor', 'utilitarios'],
        observacao: null,
      },
    },
    null,
    2,
  )

  let input = $state('')
  let view = $state<JsonView>('tree')
  let indent = $state<JsonIndent>(2)
  let minified = $state(false)
  let copied = $state(false)
  let copyTimer: ReturnType<typeof setTimeout> | undefined
  let expanded = $state<Set<string>>(new Set(['$']))

  const hasInput = $derived(input.trim().length > 0)
  const parsed = $derived(parseJson(input))

  const formatted = $derived.by(() => {
    if (!parsed.ok) return ''
    return formatJson(parsed.value, indent, minified)
  })

  const lineCount = $derived(formatted ? formatted.split('\n').length : 0)

  const copyable = $derived.by(() => {
    if (!parsed.ok) return ''
    return formatJson(parsed.value, indent, minified)
  })

  const tree = $derived.by(() => {
    if (view !== 'tree' || !parsed.ok || !hasInput) {
      return { rows: [] as JsonRow[], truncated: false }
    }
    return buildJsonRows(parsed.value, expanded)
  })

  $effect(() => {
    // Reset expansion whenever the parsed input changes. The root stays open.
    void parsed
    expanded = new Set(['$'])
  })

  function clear() {
    input = ''
    copied = false
  }

  function loadSample() {
    input = sample
    copied = false
  }

  function showFormatted(nextMinified: boolean) {
    if (!parsed.ok) return
    minified = nextMinified
    // Also format the input field itself, not only the output preview.
    input = formatJson(parsed.value, indent, nextMinified)
    view = 'text'
  }

  function handleIndentChange(event: Event) {
    const nextIndent = (event.currentTarget as HTMLSelectElement).value as JsonIndent
    indent = nextIndent
    if (parsed.ok && !minified) {
      input = formatJson(parsed.value, nextIndent, false)
    }
  }

  function useOutputAsInput() {
    if (!formatted) return
    input = formatted
    copied = false
    minified = false
    view = 'tree'
  }

  async function copyOutput() {
    if (!copyable || typeof navigator === 'undefined') return
    try {
      await navigator.clipboard.writeText(copyable)
      copied = true
      if (copyTimer) clearTimeout(copyTimer)
      copyTimer = setTimeout(() => {
        copied = false
      }, 1800)
    } catch {
      copied = false
    }
  }

  function toggleNode(id: string) {
    const next = new Set(expanded)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    expanded = next
  }

  function expandAll() {
    if (!parsed.ok) return
    expanded = new Set(collectContainerIds(parsed.value))
  }

  function collapseAll() {
    expanded = new Set()
  }

  function formatKey(key: string): string {
    return JSON.stringify(key)
  }

  function displayValue(row: JsonRow): string {
    if (row.kind === 'string') return JSON.stringify(row.value)
    if (row.kind === 'null') return 'null'
    return String(row.value)
  }

  function valueColor(kind: JsonRow['kind']): string {
    switch (kind) {
      case 'string':
        return 'text-emerald-600 dark:text-emerald-300'
      case 'number':
        return 'text-sky-600 dark:text-sky-300'
      case 'boolean':
        return 'text-amber-600 dark:text-amber-300'
      case 'null':
        return 'text-muted'
      default:
        return 'text-ink'
    }
  }

  function countLabel(count: number): string {
    return count === 1 ? '1 item' : `${count} itens`
  }
</script>

<div class="rounded-2xl border border-line bg-surface p-4 sm:rounded-3xl sm:p-6">
  <div>
    <h3 class="text-lg font-bold tracking-tight text-ink">
      JSON · Formatar e visualizar
    </h3>
    <p class="mt-1 max-w-3xl text-sm text-muted">
      Valide, formate, minifique e explore o mesmo JSON em árvore, sem separar em
      telas diferentes. Tudo fica apenas no seu navegador.
    </p>
  </div>

  <div class="mt-5 grid gap-4 lg:grid-cols-2">
    <div class="flex min-w-0 flex-col">
      <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label
          for="json-input"
          class="text-xs font-semibold uppercase tracking-wider text-muted"
        >
          JSON de entrada
        </label>
        <div class="flex items-center gap-3">
          <button
            type="button"
            onclick={loadSample}
            class="inline-flex items-center gap-1 text-xs font-medium text-muted transition hover:text-ink"
          >
            Exemplo
          </button>
          {#if input}
            <button
              type="button"
              onclick={clear}
              class="inline-flex items-center gap-1 text-xs font-medium text-muted transition hover:text-ink"
            >
              <Icon name="x" size={12} />
              Limpar
            </button>
          {/if}
        </div>
      </div>

      <textarea
        id="json-input"
        bind:value={input}
        rows="15"
        spellcheck="false"
        placeholder={'Cole ou digite seu JSON aqui... Ex.: {"nome": "ForDev", "ativo": true}'}
        class="min-h-[17rem] w-full resize-y rounded-2xl border border-line bg-canvas/60 p-3.5 font-mono text-base leading-relaxed text-ink outline-none transition placeholder:text-muted/60 focus:border-indigo-400/60 focus:ring-2 focus:ring-indigo-400/15 sm:min-h-[24rem] lg:min-h-[32rem]"
      ></textarea>
      <div class="mt-1.5 flex items-center justify-between gap-2 text-[0.7rem] text-muted">
        <span>{input.length} caracteres</span>
        {#if hasInput}
          {#if parsed.ok}
            <span class="font-medium text-emerald-600 dark:text-emerald-400">
              JSON válido
            </span>
          {:else}
            <span class="font-medium text-rose-500 dark:text-rose-400">
              JSON inválido
            </span>
          {/if}
        {/if}
      </div>
    </div>

    <div class="flex min-w-0 flex-col">
      <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div
          class="inline-flex rounded-full border border-line bg-surface-2 p-0.5"
          role="group"
          aria-label="Visualização do JSON"
        >
          <button
            type="button"
            onclick={() => (view = 'tree')}
            aria-pressed={view === 'tree'}
            class={`rounded-full px-3 py-1 text-[0.7rem] font-semibold transition ${
              view === 'tree'
                ? 'bg-ink text-canvas shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            Árvore
          </button>
          <button
            type="button"
            onclick={() => (view = 'text')}
            aria-pressed={view === 'text'}
            class={`rounded-full px-3 py-1 text-[0.7rem] font-semibold transition ${
              view === 'text'
                ? 'bg-ink text-canvas shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            Texto
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div
            class="inline-flex rounded-full border border-line bg-surface-2 p-0.5"
            role="group"
            aria-label="Formatação do JSON"
          >
            <button
              type="button"
              onclick={() => showFormatted(false)}
              disabled={!parsed.ok}
              aria-pressed={view === 'text' && !minified}
              title="Formata o JSON e atualiza o campo de entrada"
              class={`rounded-full px-2.5 py-1 text-[0.7rem] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                view === 'text' && !minified
                  ? 'bg-ink text-canvas shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Formatar
            </button>
            <button
              type="button"
              onclick={() => showFormatted(true)}
              disabled={!parsed.ok}
              aria-pressed={view === 'text' && minified}
              title="Minifica o JSON e atualiza o campo de entrada"
              class={`rounded-full px-2.5 py-1 text-[0.7rem] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                view === 'text' && minified
                  ? 'bg-ink text-canvas shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Minificar
            </button>
          </div>

          {#if view === 'text' && !minified}
            <select
              aria-label="Indentação"
              value={indent}
              onchange={handleIndentChange}
              class="rounded-lg border border-line bg-surface px-2 py-1 text-[0.7rem] font-medium text-ink outline-none transition focus:border-indigo-400/60"
            >
              <option value={2}>2 espaços</option>
              <option value={4}>4 espaços</option>
              <option value={'\t'}>Tab</option>
            </select>
          {/if}

          {#if view === 'tree' && parsed.ok && hasInput}
            <button
              type="button"
              onclick={expandAll}
              class="inline-flex items-center gap-1 text-xs font-medium text-muted transition hover:text-ink"
            >
              <Icon name="chevron-down" size={12} />
              Expandir tudo
            </button>
            <button
              type="button"
              onclick={collapseAll}
              class="inline-flex items-center gap-1 text-xs font-medium text-muted transition hover:text-ink"
            >
              <Icon name="chevron-right" size={12} />
              Recolher tudo
            </button>
          {/if}

          {#if copyable}
            {#if view === 'text'}
              <button
                type="button"
                onclick={useOutputAsInput}
                class="inline-flex items-center gap-1 text-xs font-medium text-muted transition hover:text-ink"
                title="Usar o resultado como nova entrada"
              >
                <Icon name="arrow-left-right" size={12} />
                Usar como entrada
              </button>
            {/if}
            <button
              type="button"
              onclick={copyOutput}
              class="inline-flex items-center gap-1 text-xs font-medium text-muted transition hover:text-ink"
            >
              <Icon name={copied ? 'check' : 'copy'} size={12} />
              {copied ? 'Copiado!' : 'Copiar'}
            </button>
          {/if}
        </div>
      </div>

      <div
        class={view === 'tree'
          ? 'min-h-[17rem] max-h-[60vh] overflow-auto rounded-2xl border border-line bg-surface-2/40 p-2.5 sm:min-h-[24rem] sm:max-h-[70vh] lg:min-h-[32rem]'
          : 'contents'}
      >
        {#if !hasInput}
          <div
            class="flex min-h-[17rem] flex-col items-center justify-center rounded-2xl border border-line bg-surface-2/40 p-6 text-center sm:min-h-[24rem] lg:min-h-[32rem]"
          >
            <span
              class="flex size-12 items-center justify-center rounded-2xl border border-line bg-surface text-muted"
            >
              <Icon name="braces" size={22} />
            </span>
            <p class="mt-3 text-sm font-medium text-ink">Cole um JSON para começar</p>
            <p class="mt-1 max-w-xs text-xs leading-relaxed text-muted">
              Valide, formate, minifique ou visualize a estrutura em árvore.
            </p>
          </div>
        {:else if !parsed.ok}
          <div
            class="flex min-h-[17rem] items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/5 p-5 text-center sm:min-h-[24rem] lg:min-h-[32rem]"
            role="alert"
          >
            <div>
              <span
                class="mx-auto flex size-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500 dark:text-rose-400"
              >
                <Icon name="x" size={18} />
              </span>
              <p class="mt-2.5 text-sm font-medium text-ink">{parsed.error.message}</p>
              {#if parsed.error.line && parsed.error.column}
                <p class="mt-1 text-xs text-muted">
                  Linha {parsed.error.line}, coluna {parsed.error.column}
                </p>
              {/if}
            </div>
          </div>
        {:else if view === 'tree'}
          {#each tree.rows as row (row.id)}
            {#if row.kind === 'close'}
              <div
                class="px-2 font-mono text-xs leading-6 text-muted"
                style={`padding-left: ${row.depth * 1.25 + 1.75}rem`}
              >
                {row.closing}
              </div>
            {:else}
              <div
                class="flex items-start gap-1 rounded-lg px-2 py-0.5 font-mono text-xs leading-6 transition hover:bg-surface-2/80"
                style={`padding-left: ${row.depth * 1.25 + 0.5}rem`}
              >
                {#if row.expandable}
                  <button
                    type="button"
                    onclick={() => toggleNode(row.id)}
                    aria-expanded={row.expanded}
                    aria-label={row.expanded ? 'Recolher nó' : 'Expandir nó'}
                    class="mt-1 flex size-4 shrink-0 items-center justify-center rounded text-muted transition hover:bg-surface hover:text-ink"
                  >
                    <Icon
                      name={row.expanded ? 'chevron-down' : 'chevron-right'}
                      size={12}
                    />
                  </button>
                {:else}
                  <span class="mt-0.5 size-4 shrink-0"></span>
                {/if}

                <span class="min-w-0 whitespace-pre-wrap break-words">
                  {#if row.key !== null}
                    <span class="text-violet-600 dark:text-violet-300">
                      {formatKey(row.key)}
                    </span><span class="text-muted">: </span>
                  {/if}

                  {#if row.kind === 'object' || row.kind === 'array'}
                    <span class="text-muted">{row.kind === 'object' ? '{' : '['}</span>
                    {#if !row.expanded}
                      {#if row.childCount > 0}
                        <span class="text-muted">…</span>
                        <span class="text-muted">{row.closing}</span>
                        <span
                          class="ml-1.5 inline-flex items-center rounded-full border border-line bg-surface px-1.5 py-0.5 text-[0.6rem] font-semibold leading-none text-muted"
                        >
                          {countLabel(row.childCount)}
                        </span>
                      {:else}
                        <span class="text-muted">{row.closing}</span>
                      {/if}
                    {/if}
                  {:else}
                    <span class={valueColor(row.kind as JsonKind)}>
                      {displayValue(row)}
                    </span>
                  {/if}
                </span>
              </div>
            {/if}
          {/each}

          {#if tree.truncated}
            <p class="px-3 py-2 text-[0.7rem] text-muted">
              Mostrando os primeiros 2.000 nós da árvore. Feche alguns objetos para
              visualizar o restante.
            </p>
          {/if}
        {:else}
          <textarea
            id="json-format-output"
            readonly
            value={formatted}
            rows="15"
            spellcheck="false"
            class="min-h-[17rem] w-full resize-y rounded-2xl border border-line bg-surface-2/60 p-3.5 font-mono text-base leading-relaxed text-ink outline-none focus:border-indigo-400/60 focus:ring-2 focus:ring-indigo-400/15 sm:min-h-[24rem] lg:min-h-[32rem]"
          ></textarea>
        {/if}
      </div>

      <p class="mt-1.5 text-[0.7rem] text-muted">
        {#if view === 'tree' && parsed.ok && hasInput}
          Clique nas setas para expandir ou recolher objetos e arrays.
        {:else if view === 'text' && parsed.ok && hasInput}
          {formatted.length} caracteres · {lineCount}
          {lineCount === 1 ? 'linha' : 'linhas'}
        {:else if !hasInput}
          O resultado aparece aqui conforme você digita.
        {:else}
          Corrija o JSON para visualizar o resultado.
        {/if}
      </p>
    </div>
  </div>
</div>
