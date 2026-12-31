<script lang="ts">
  import { onMount } from 'svelte'
  import Icon from './Icon.svelte'
  import { getPdfEngine } from './pdfEngine'
  import {
    buildPdfOutputName,
    describePdfError,
    formatFileSize,
    isPdfFile,
    type PdfMode,
  } from './pdf'

  let {
    mode,
    onSwitchMode,
  }: {
    mode: PdfMode
    onSwitchMode: () => void
  } = $props()

  interface PdfResult {
    bytes: Uint8Array<ArrayBuffer>
    filename: string
    size: number
    warnings: string[]
  }

  const inputClass =
    'w-full rounded-xl border border-line bg-canvas/60 px-3.5 py-2.5 text-base text-ink outline-none transition placeholder:text-muted/60 focus:border-indigo-400/60 focus:ring-2 focus:ring-indigo-400/15 sm:text-sm'

  let file = $state<File | null>(null)
  let fileInput: HTMLInputElement | undefined = $state()
  let isDragging = $state(false)

  let password = $state('')
  let ownerPassword = $state('')
  let showPassword = $state(false)
  let showOwnerPassword = $state(false)

  let allowPrint = $state(true)
  let allowModify = $state(false)
  let allowExtract = $state(true)
  let allowAnnotate = $state(false)

  let processing = $state(false)
  let progress = $state<number | null>(null)
  let error = $state('')
  let engineStatus = $state<'loading' | 'ready' | 'error'>('loading')
  let result = $state<PdfResult | null>(null)

  const isUnlock = $derived(mode === 'unlock')
  const canProcess = $derived(
    Boolean(file) && !processing && (isUnlock || password.length > 0),
  )

  onMount(() => {
    let active = true
    engineStatus = 'loading'

    void getPdfEngine()
      .then(() => {
        if (active) engineStatus = 'ready'
      })
      .catch(() => {
        if (active) engineStatus = 'error'
      })

    return () => {
      active = false
    }
  })

  function openFilePicker() {
    fileInput?.click()
  }

  function selectFile(next: File | undefined) {
    if (!next) return

    if (!isPdfFile(next)) {
      file = null
      result = null
      error = 'Envie um arquivo PDF (.pdf).'
      return
    }

    file = next
    password = ''
    ownerPassword = ''
    showPassword = false
    showOwnerPassword = false
    result = null
    error = ''
    if (fileInput) fileInput.value = ''
  }

  function handleInputChange(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    selectFile(input.files?.[0])
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    isDragging = false
    if (processing) return
    selectFile(event.dataTransfer?.files?.[0])
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault()
    if (!processing) isDragging = true
  }

  function handleDragLeave(event: DragEvent) {
    if (event.currentTarget === event.target) isDragging = false
  }

  function removeFile() {
    file = null
    password = ''
    ownerPassword = ''
    showPassword = false
    showOwnerPassword = false
    result = null
    error = ''
    progress = null
    if (fileInput) fileInput.value = ''
  }

  async function processPdf() {
    if (!file || processing) return
    if (!isUnlock && !password) {
      error = 'Informe uma senha para proteger o PDF.'
      return
    }

    processing = true
    progress = null
    error = ''
    result = null

    let qpdf
    try {
      const engine = await getPdfEngine()
      qpdf = engine.qpdf
      engineStatus = 'ready'
    } catch (loadError: unknown) {
      engineStatus = 'error'
      error = describePdfError(loadError, mode, Boolean(password))
      processing = false
      return
    }

    try {
      const onProgress = (percent: number) => {
        progress = percent
      }

      const response = isUnlock
        ? await qpdf.decrypt(file, { password, onProgress })
        : await qpdf.encrypt(file, {
            userPassword: password,
            ownerPassword: ownerPassword || password,
            bits: 256,
            allow: {
              print: allowPrint,
              modify: allowModify,
              extract: allowExtract,
              annotate: allowAnnotate,
            },
            onProgress,
          })

      result = {
        bytes: response.output,
        filename: buildPdfOutputName(file.name, mode),
        size: response.output.byteLength,
        warnings: response.warnings,
      }
    } catch (operationError: unknown) {
      error = describePdfError(operationError, mode, Boolean(password))
    } finally {
      processing = false
      progress = null
    }
  }

  function downloadResult() {
    if (!result) return

    const blob = new Blob([result.bytes], { type: 'application/pdf' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = result.filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
  }
</script>

<div class="rounded-2xl border border-line bg-surface p-4 sm:rounded-3xl sm:p-6">
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h3 class="text-lg font-bold tracking-tight text-ink">
        PDF · {isUnlock ? 'Remover senha' : 'Adicionar senha'}
      </h3>
      <p class="mt-1 max-w-2xl text-sm text-muted">
        {isUnlock
          ? 'Informe a senha do PDF para gerar uma nova cópia sem proteção. O arquivo e a senha não saem do seu navegador.'
          : 'Proteja o PDF com senha de abertura e permissões opcionais usando AES-256. O arquivo e a senha não saem do seu navegador.'}
      </p>
    </div>

    <button
      type="button"
      onclick={onSwitchMode}
      class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3.5 py-2 text-xs font-semibold text-muted transition hover:border-indigo-400/40 hover:text-ink"
    >
      <Icon name="arrow-left-right" size={13} />
      {isUnlock ? 'Ir para Adicionar senha' : 'Ir para Remover senha'}
    </button>
  </div>

  <div class="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
    <div class="min-w-0 space-y-4">
      <div>
        <p class="mb-1.5 text-xs font-semibold text-ink">Arquivo PDF</p>
        <input
          bind:this={fileInput}
          type="file"
          accept="application/pdf,.pdf"
          class="hidden"
          onchange={handleInputChange}
        />

        <div
          role="group"
          aria-label="Selecionar arquivo PDF"
          ondragover={handleDragOver}
          ondragleave={handleDragLeave}
          ondrop={handleDrop}
          class={`rounded-2xl border border-dashed transition ${
            isDragging
              ? 'border-indigo-400 bg-indigo-500/10'
              : file
                ? 'border-line bg-surface-2/40'
                : 'border-line bg-surface-2/40 hover:border-indigo-400/50 hover:bg-surface-2/70'
          }`}
        >
          {#if file}
            <div class="flex items-center gap-3 p-3 sm:p-4">
              <span
                class="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-rose-500 dark:text-rose-400"
              >
                <Icon name="file-text" size={21} />
              </span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold text-ink">{file.name}</p>
                <p class="mt-0.5 text-xs text-muted">
                  PDF · {formatFileSize(file.size)}
                </p>
              </div>
              <button
                type="button"
                onclick={openFilePicker}
                disabled={processing}
                class="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                Trocar
              </button>
              <button
                type="button"
                onclick={removeFile}
                disabled={processing}
                class="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Remover arquivo"
              >
                <Icon name="x" size={15} />
              </button>
            </div>
          {:else}
            <button
              type="button"
              onclick={openFilePicker}
              class="flex w-full flex-col items-center justify-center rounded-2xl px-4 py-9 text-center outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 sm:py-10"
            >
              <span
                class="flex size-12 items-center justify-center rounded-2xl border border-line bg-surface text-muted"
              >
                <Icon name="file-text" size={22} />
              </span>
              <span class="mt-3 text-sm font-semibold text-ink">
                Arraste um PDF aqui ou clique para selecionar
              </span>
              <span class="mt-1 text-xs text-muted">
                Arquivos .pdf são processados localmente, sem upload.
              </span>
              <span
                class="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-canvas"
              >
                <Icon name="upload" size={13} />
                Escolher PDF
              </span>
            </button>
          {/if}
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class={isUnlock ? 'sm:col-span-2' : ''}>
          <label for="pdf-password" class="mb-1.5 block text-xs font-semibold text-ink">
            {isUnlock ? 'Senha do PDF' : 'Senha de abertura'}
          </label>
          <div class="relative">
            <input
              id="pdf-password"
              type={showPassword ? 'text' : 'password'}
              bind:value={password}
              placeholder={isUnlock ? 'Digite a senha do PDF' : 'Crie uma senha para abrir o PDF'}
              class={`${inputClass} pr-11`}
              autocomplete={isUnlock ? 'current-password' : 'new-password'}
              spellcheck="false"
            />
            <button
              type="button"
              onclick={() => (showPassword = !showPassword)}
              class="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink"
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
            >
              <Icon name={showPassword ? 'eye-off' : 'eye'} size={16} />
            </button>
          </div>
          <p class="mt-1.5 text-[0.7rem] leading-relaxed text-muted">
            {isUnlock
              ? 'Informe a senha de abertura ou de proprietário. Se o PDF abre sem pedir senha, deixe em branco.'
              : 'Use uma senha forte. Ela é usada apenas neste dispositivo e não é armazenada.'}
          </p>
        </div>

        {#if !isUnlock}
          <div class="sm:col-span-2">
            <label
              for="pdf-owner-password"
              class="mb-1.5 block text-xs font-semibold text-ink"
            >
              Senha de proprietário (opcional)
            </label>
            <div class="relative">
              <input
                id="pdf-owner-password"
                type={showOwnerPassword ? 'text' : 'password'}
                bind:value={ownerPassword}
                placeholder="Se vazio, usa a mesma senha de abertura"
                class={`${inputClass} pr-11`}
                autocomplete="new-password"
                spellcheck="false"
              />
              <button
                type="button"
                onclick={() => (showOwnerPassword = !showOwnerPassword)}
                class="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink"
                aria-label={showOwnerPassword ? 'Ocultar senha' : 'Mostrar senha'}
                title={showOwnerPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                <Icon name={showOwnerPassword ? 'eye-off' : 'eye'} size={16} />
              </button>
            </div>
            <p class="mt-1.5 text-[0.7rem] leading-relaxed text-muted">
              Controla permissões e alterações no PDF. Guarde-a em local seguro.
            </p>
          </div>

          <fieldset class="sm:col-span-2">
            <legend class="mb-1.5 text-xs font-semibold text-ink">Permissões</legend>
            <div class="grid gap-2 rounded-2xl border border-line bg-surface-2/40 p-3 sm:grid-cols-2">
              <label class="flex items-center gap-2 text-xs font-medium text-muted">
                <input
                  type="checkbox"
                  bind:checked={allowPrint}
                  class="size-4 rounded border-line accent-indigo-500"
                />
                Permitir impressão
              </label>
              <label class="flex items-center gap-2 text-xs font-medium text-muted">
                <input
                  type="checkbox"
                  bind:checked={allowExtract}
                  class="size-4 rounded border-line accent-indigo-500"
                />
                Permitir cópia de texto/imagens
              </label>
              <label class="flex items-center gap-2 text-xs font-medium text-muted">
                <input
                  type="checkbox"
                  bind:checked={allowModify}
                  class="size-4 rounded border-line accent-indigo-500"
                />
                Permitir edição do conteúdo
              </label>
              <label class="flex items-center gap-2 text-xs font-medium text-muted">
                <input
                  type="checkbox"
                  bind:checked={allowAnnotate}
                  class="size-4 rounded border-line accent-indigo-500"
                />
                Permitir anotações e comentários
              </label>
            </div>
          </fieldset>
        {/if}
      </div>

      <button
        type="button"
        onclick={processPdf}
        disabled={!canProcess}
        class="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-4 py-3 text-sm font-semibold text-canvas transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {#if processing}
          <span
            class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          ></span>
          Processando...
        {:else}
          <Icon name={isUnlock ? 'unlock' : 'lock'} size={16} />
          {isUnlock ? 'Remover senha' : 'Proteger PDF'}
        {/if}
      </button>

      {#if error}
        <div
          class="flex items-start gap-3 rounded-2xl border border-rose-400/30 bg-rose-500/5 p-4"
          role="alert"
        >
          <span
            class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-500 dark:text-rose-400"
          >
            <Icon name="x" size={15} />
          </span>
          <p class="min-w-0 text-xs leading-relaxed text-muted">{error}</p>
        </div>
      {/if}
    </div>

    <div class="lg:sticky lg:top-24 lg:self-start">
      <div class="rounded-2xl border border-line bg-surface-2/40 p-4">
        {#if processing}
          <div class="flex min-h-[220px] flex-col items-center justify-center text-center">
            <span
              class="size-9 animate-spin rounded-full border-2 border-muted border-t-transparent"
            ></span>
            <p class="mt-3 text-sm font-semibold text-ink">Processando PDF...</p>
            {#if progress !== null}
              <div class="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                <div
                  class="h-full rounded-full bg-indigo-500 transition-[width]"
                  style={`width: ${progress}%`}
                ></div>
              </div>
              <p class="mt-1.5 text-xs text-muted">{progress}%</p>
            {:else}
              <p class="mt-1 text-xs leading-relaxed text-muted">
                O processamento acontece em um Web Worker.
              </p>
            {/if}
          </div>
        {:else if result}
          <div class="flex min-h-[220px] flex-col">
            <span
              class="flex size-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            >
              <Icon name="check" size={20} strokeWidth={2.5} />
            </span>
            <p class="mt-3 text-sm font-semibold text-ink">
              {isUnlock ? 'PDF sem senha gerado' : 'PDF protegido gerado'}
            </p>
            <p class="mt-1 break-all text-xs text-muted">{result.filename}</p>
            <p class="mt-0.5 text-xs text-muted">{formatFileSize(result.size)}</p>

            {#if result.warnings.length > 0}
              <p class="mt-2 text-[0.7rem] leading-relaxed text-amber-700 dark:text-amber-300">
                O PDF tinha avisos de estrutura e foi reparado durante o processamento.
              </p>
            {/if}

            <div class="mt-auto space-y-2 pt-4">
              <button
                type="button"
                onclick={downloadResult}
                class="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-ink px-3.5 py-2.5 text-xs font-semibold text-canvas transition hover:opacity-90"
              >
                <Icon name="download" size={14} />
                Baixar PDF
              </button>
              <button
                type="button"
                onclick={removeFile}
                class="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink transition hover:border-indigo-400/50"
              >
                <Icon name="rotate-ccw" size={14} />
                Processar outro PDF
              </button>
            </div>
          </div>
        {:else}
          <div class="flex min-h-[220px] flex-col">
            <span
              class="flex size-11 items-center justify-center rounded-xl border border-line bg-surface text-muted"
            >
              <Icon name={isUnlock ? 'unlock' : 'lock'} size={20} />
            </span>
            <p class="mt-3 text-sm font-semibold text-ink">
              {isUnlock ? 'Remover proteção por senha' : 'Proteger com senha'}
            </p>
            <p class="mt-1 text-xs leading-relaxed text-muted">
              {isUnlock
                ? 'Selecione o PDF e informe a senha para gerar uma cópia sem criptografia.'
                : 'Selecione o PDF, defina a senha de abertura e as permissões desejadas.'}
            </p>
            <ul class="mt-auto space-y-1.5 pt-4 text-[0.7rem] text-muted">
              <li class="flex items-center gap-1.5">
                <Icon name="check" size={12} className="shrink-0 text-emerald-500" />
                100% local no navegador
              </li>
              <li class="flex items-center gap-1.5">
                <Icon name="check" size={12} className="shrink-0 text-emerald-500" />
                Nenhum upload para servidor
              </li>
              <li class="flex items-center gap-1.5">
                <Icon name="check" size={12} className="shrink-0 text-emerald-500" />
                {isUnlock ? 'Saída sem criptografia' : 'Criptografia AES-256'}
              </li>
            </ul>
            <p class="mt-3 border-t border-line pt-3 text-[0.68rem] text-muted">
              {#if engineStatus === 'loading'}
                Carregando motor de PDF...
              {:else if engineStatus === 'ready'}
                Motor de PDF pronto.
              {:else}
                Motor de PDF indisponível. Verifique sua conexão.
              {/if}
            </p>
          </div>
        {/if}
      </div>
    </div>
  </div>
</div>
