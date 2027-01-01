<script lang="ts">
  import { onMount } from 'svelte'
  import Icon from './Icon.svelte'
  import { getPdfEngine } from './pdfEngine'
  import { i18nState, t } from './i18n.svelte'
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
      error = t('pdf.errorInvalidFile')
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
      error = t('pdf.errorPasswordRequired')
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
      error = describePdfError(loadError, mode, Boolean(password), t)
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
      error = describePdfError(operationError, mode, Boolean(password), t)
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
        PDF · {t(isUnlock ? 'pdf.unlockTitle' : 'pdf.protectTitle')}
      </h3>
      <p class="mt-1 max-w-2xl text-sm text-muted">
        {t(isUnlock ? 'pdf.unlockDesc' : 'pdf.protectDesc')}
      </p>
    </div>

    <button
      type="button"
      onclick={onSwitchMode}
      class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3.5 py-2 text-xs font-semibold text-muted transition hover:border-indigo-400/40 hover:text-ink"
    >
      <Icon name="arrow-left-right" size={13} />
      {t(isUnlock ? 'pdf.switchToProtect' : 'pdf.switchToUnlock')}
    </button>
  </div>

  <div class="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
    <div class="min-w-0 space-y-4">
      <div>
        <p class="mb-1.5 text-xs font-semibold text-ink">{t('pdf.fileLabel')}</p>
        <input
          bind:this={fileInput}
          type="file"
          accept="application/pdf,.pdf"
          class="hidden"
          onchange={handleInputChange}
        />

        <div
          role="group"
          aria-label={t('pdf.fileSelectAria')}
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
                  PDF · {formatFileSize(file.size, i18nState.locale)}
                </p>
              </div>
              <button
                type="button"
                onclick={openFilePicker}
                disabled={processing}
                class="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t('pdf.replaceFile')}
              </button>
              <button
                type="button"
                onclick={removeFile}
                disabled={processing}
                class="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={t('pdf.removeFile')}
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
                {t('pdf.dropTitle')}
              </span>
              <span class="mt-1 text-xs text-muted">
                {t('pdf.dropDesc')}
              </span>
              <span
                class="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-canvas"
              >
                <Icon name="upload" size={13} />
                {t('pdf.choosePdf')}
              </span>
            </button>
          {/if}
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class={isUnlock ? 'sm:col-span-2' : ''}>
          <label for="pdf-password" class="mb-1.5 block text-xs font-semibold text-ink">
            {t(isUnlock ? 'pdf.unlockPasswordLabel' : 'pdf.protectPasswordLabel')}
          </label>
          <div class="relative">
            <input
              id="pdf-password"
              type={showPassword ? 'text' : 'password'}
              bind:value={password}
              placeholder={t(isUnlock ? 'pdf.unlockPasswordPlaceholder' : 'pdf.protectPasswordPlaceholder')}
              class={`${inputClass} pr-11`}
              autocomplete={isUnlock ? 'current-password' : 'new-password'}
              spellcheck="false"
            />
            <button
              type="button"
              onclick={() => (showPassword = !showPassword)}
              class="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink"
              aria-label={t(showPassword ? 'pdf.hidePassword' : 'pdf.showPassword')}
              title={t(showPassword ? 'pdf.hidePassword' : 'pdf.showPassword')}
            >
              <Icon name={showPassword ? 'eye-off' : 'eye'} size={16} />
            </button>
          </div>
          <p class="mt-1.5 text-[0.7rem] leading-relaxed text-muted">
            {t(isUnlock ? 'pdf.unlockPasswordHint' : 'pdf.protectPasswordHint')}
          </p>
        </div>

        {#if !isUnlock}
          <div class="sm:col-span-2">
            <label
              for="pdf-owner-password"
              class="mb-1.5 block text-xs font-semibold text-ink"
            >
              {t('pdf.ownerPasswordLabel')}
            </label>
            <div class="relative">
              <input
                id="pdf-owner-password"
                type={showOwnerPassword ? 'text' : 'password'}
                bind:value={ownerPassword}
                placeholder={t('pdf.ownerPasswordPlaceholder')}
                class={`${inputClass} pr-11`}
                autocomplete="new-password"
                spellcheck="false"
              />
              <button
                type="button"
                onclick={() => (showOwnerPassword = !showOwnerPassword)}
                class="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink"
                aria-label={t(showOwnerPassword ? 'pdf.hidePassword' : 'pdf.showPassword')}
                title={t(showOwnerPassword ? 'pdf.hidePassword' : 'pdf.showPassword')}
              >
                <Icon name={showOwnerPassword ? 'eye-off' : 'eye'} size={16} />
              </button>
            </div>
            <p class="mt-1.5 text-[0.7rem] leading-relaxed text-muted">
              {t('pdf.ownerPasswordHint')}
            </p>
          </div>

          <fieldset class="sm:col-span-2">
            <legend class="mb-1.5 text-xs font-semibold text-ink">{t('pdf.permissions')}</legend>
            <div class="grid gap-2 rounded-2xl border border-line bg-surface-2/40 p-3 sm:grid-cols-2">
              <label class="flex items-center gap-2 text-xs font-medium text-muted">
                <input
                  type="checkbox"
                  bind:checked={allowPrint}
                  class="size-4 rounded border-line accent-indigo-500"
                />
                {t('pdf.allowPrint')}
              </label>
              <label class="flex items-center gap-2 text-xs font-medium text-muted">
                <input
                  type="checkbox"
                  bind:checked={allowExtract}
                  class="size-4 rounded border-line accent-indigo-500"
                />
                {t('pdf.allowExtract')}
              </label>
              <label class="flex items-center gap-2 text-xs font-medium text-muted">
                <input
                  type="checkbox"
                  bind:checked={allowModify}
                  class="size-4 rounded border-line accent-indigo-500"
                />
                {t('pdf.allowModify')}
              </label>
              <label class="flex items-center gap-2 text-xs font-medium text-muted">
                <input
                  type="checkbox"
                  bind:checked={allowAnnotate}
                  class="size-4 rounded border-line accent-indigo-500"
                />
                {t('pdf.allowAnnotate')}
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
          {t('pdf.processingButton')}
        {:else}
          <Icon name={isUnlock ? 'unlock' : 'lock'} size={16} />
          {t(isUnlock ? 'pdf.unlockButton' : 'pdf.protectButton')}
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
            <p class="mt-3 text-sm font-semibold text-ink">{t('pdf.processingTitle')}</p>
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
                {t('pdf.webWorkerHint')}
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
              {t(isUnlock ? 'pdf.resultUnlockTitle' : 'pdf.resultProtectTitle')}
            </p>
            <p class="mt-1 break-all text-xs text-muted">{result.filename}</p>
            <p class="mt-0.5 text-xs text-muted">{formatFileSize(result.size, i18nState.locale)}</p>

            {#if result.warnings.length > 0}
              <p class="mt-2 text-[0.7rem] leading-relaxed text-amber-700 dark:text-amber-300">
                {t('pdf.warnings')}
              </p>
            {/if}

            <div class="mt-auto space-y-2 pt-4">
              <button
                type="button"
                onclick={downloadResult}
                class="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-ink px-3.5 py-2.5 text-xs font-semibold text-canvas transition hover:opacity-90"
              >
                <Icon name="download" size={14} />
                {t('pdf.download')}
              </button>
              <button
                type="button"
                onclick={removeFile}
                class="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink transition hover:border-indigo-400/50"
              >
                <Icon name="rotate-ccw" size={14} />
                {t('pdf.processAnother')}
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
              {t(isUnlock ? 'pdf.emptyUnlockTitle' : 'pdf.emptyProtectTitle')}
            </p>
            <p class="mt-1 text-xs leading-relaxed text-muted">
              {t(isUnlock ? 'pdf.emptyUnlockDesc' : 'pdf.emptyProtectDesc')}
            </p>
            <ul class="mt-auto space-y-1.5 pt-4 text-[0.7rem] text-muted">
              <li class="flex items-center gap-1.5">
                <Icon name="check" size={12} className="shrink-0 text-emerald-500" />
                {t('pdf.featureLocal')}
              </li>
              <li class="flex items-center gap-1.5">
                <Icon name="check" size={12} className="shrink-0 text-emerald-500" />
                {t('pdf.featureNoUpload')}
              </li>
              <li class="flex items-center gap-1.5">
                <Icon name="check" size={12} className="shrink-0 text-emerald-500" />
                {t(isUnlock ? 'pdf.featureUnlockOutput' : 'pdf.featureAes')}
              </li>
            </ul>
            <p class="mt-3 border-t border-line pt-3 text-[0.68rem] text-muted">
              {#if engineStatus === 'loading'}
                {t('pdf.engineLoading')}
              {:else if engineStatus === 'ready'}
                {t('pdf.engineReady')}
              {:else}
                {t('pdf.engineUnavailable')}
              {/if}
            </p>
          </div>
        {/if}
      </div>
    </div>
  </div>
</div>
