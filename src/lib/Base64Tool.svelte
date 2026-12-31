<script lang="ts">
  import { encodeBase64, decodeBase64 } from './base64'
  import Icon from './Icon.svelte'

  let {
    mode,
    onSwitchMode,
  }: {
    mode: 'encode' | 'decode'
    onSwitchMode: () => void
  } = $props()

  let input = $state('')
  let copied = $state(false)
  let copyTimer: ReturnType<typeof setTimeout> | undefined

  const result = $derived.by(() => {
    if (!input) return { value: '', error: null as string | null }

    try {
      const value = mode === 'encode' ? encodeBase64(input) : decodeBase64(input)
      return { value, error: null as string | null }
    } catch {
      return {
        value: '',
        error:
          mode === 'decode'
            ? 'Não foi possível decodificar: verifique se o texto é um Base64 válido.'
            : 'Não foi possível codificar o texto informado.',
      }
    }
  })

  function clear() {
    input = ''
    copied = false
  }

  function useOutputAsInput() {
    if (!result.value) return
    input = result.value
    copied = false
  }

  async function copyOutput() {
    if (!result.value || typeof navigator === 'undefined') return
    try {
      await navigator.clipboard.writeText(result.value)
      copied = true
      if (copyTimer) clearTimeout(copyTimer)
      copyTimer = setTimeout(() => {
        copied = false
      }, 1800)
    } catch {
      copied = false
    }
  }
</script>

<div class="rounded-2xl border border-line bg-surface p-4 sm:rounded-3xl sm:p-6">
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h3 class="text-lg font-bold tracking-tight text-ink">
        Base64 · {mode === 'encode' ? 'Codificar' : 'Decodificar'}
      </h3>
      <p class="mt-1 max-w-2xl text-sm text-muted">
        {mode === 'encode'
          ? 'Converta texto em Base64 com suporte a acentos e emojis. Tudo acontece no seu navegador.'
          : 'Converta um texto em Base64 de volta para texto legível. Aceita Base64 URL-safe e sem padding.'}
      </p>
    </div>

    <button
      type="button"
      onclick={onSwitchMode}
      class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3.5 py-2 text-xs font-semibold text-muted transition hover:border-indigo-400/40 hover:text-ink"
    >
      <Icon name="arrow-left-right" size={13} />
      {mode === 'encode' ? 'Ir para Decodificar' : 'Ir para Codificar'}
    </button>
  </div>

  <div class="mt-5 grid gap-4 lg:grid-cols-2">
    <div class="flex min-w-0 flex-col">
      <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label for="base64-input" class="text-xs font-semibold uppercase tracking-wider text-muted">
          {mode === 'encode' ? 'Texto original' : 'Base64'}
        </label>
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
      <textarea
        id="base64-input"
        bind:value={input}
        rows="10"
        spellcheck="false"
        placeholder={mode === 'encode'
          ? 'Digite ou cole o texto aqui...'
          : 'Cole o texto em Base64 aqui...'}
        class="min-h-[12rem] w-full resize-y rounded-2xl border border-line bg-canvas/60 p-3.5 font-mono text-base leading-relaxed sm:min-h-[15rem] sm:text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-indigo-400/60 focus:ring-2 focus:ring-indigo-400/15"
      ></textarea>
      <p class="mt-1.5 text-[0.7rem] text-muted">{input.length} caracteres</p>
    </div>

    <div class="flex min-w-0 flex-col">
      <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label for="base64-output" class="text-xs font-semibold uppercase tracking-wider text-muted">
          {mode === 'encode' ? 'Base64' : 'Texto decodificado'}
        </label>
        <div class="flex flex-wrap items-center gap-3">
          {#if result.value}
            <button
              type="button"
              onclick={useOutputAsInput}
              class="inline-flex items-center gap-1 text-xs font-medium text-muted transition hover:text-ink"
              title="Usar o resultado como nova entrada"
            >
              <Icon name="arrow-left-right" size={12} />
              Usar como entrada
            </button>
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

      {#if result.error}
        <div
          class="flex min-h-[12rem] items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/5 p-5 text-center sm:min-h-[15rem]"
          role="alert"
        >
          <div>
            <span
              class="mx-auto flex size-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500 dark:text-rose-400"
            >
              <Icon name="x" size={18} />
            </span>
            <p class="mt-2.5 text-sm font-medium text-ink">{result.error}</p>
          </div>
        </div>
      {:else}
        <textarea
          id="base64-output"
          readonly
          value={result.value}
          rows="10"
          placeholder="O resultado aparece aqui automaticamente..."
          class="min-h-[12rem] w-full resize-y rounded-2xl border border-line bg-surface-2/60 p-3.5 font-mono text-base leading-relaxed sm:min-h-[15rem] sm:text-sm text-ink outline-none placeholder:text-muted/60 focus:border-indigo-400/60 focus:ring-2 focus:ring-indigo-400/15"
        ></textarea>
      {/if}
      <p class="mt-1.5 text-[0.7rem] text-muted">
        {result.value.length} caracteres
      </p>
    </div>
  </div>
</div>
