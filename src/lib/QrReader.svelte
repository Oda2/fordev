<script lang="ts">
  import jsQR from 'jsqr'
  import Icon from './Icon.svelte'

  type Status = 'idle' | 'reading' | 'success' | 'error'

  let status = $state<Status>('idle')
  let result = $state('')
  let errorMessage = $state('')
  let fileName = $state('')
  let isDragging = $state(false)
  let copied = $state(false)
  let copyTimer: ReturnType<typeof setTimeout> | undefined
  let fileInput: HTMLInputElement | undefined = $state()

  const isLink = $derived(/^https?:\/\//i.test(result.trim()))

  function reset() {
    status = 'idle'
    result = ''
    errorMessage = ''
    fileName = ''
    isDragging = false
    copied = false
    if (fileInput) fileInput.value = ''
  }

  function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('Falha ao carregar imagem'))
      image.src = url
    })
  }

  async function handleFile(file: File | undefined) {
    if (!file) return

    if (!file.type.startsWith('image/')) {
      status = 'error'
      result = ''
      fileName = file.name
      errorMessage = 'Envie um arquivo de imagem (PNG, JPG, WEBP, GIF...).'
      return
    }

    status = 'reading'
    result = ''
    errorMessage = ''
    fileName = file.name
    copied = false

    const objectUrl = URL.createObjectURL(file)

    try {
      const image = await loadImage(objectUrl)
      const maxDimension = 2400
      const scale = Math.min(
        1,
        maxDimension / Math.max(image.naturalWidth, image.naturalHeight),
      )
      const width = Math.max(1, Math.round(image.naturalWidth * scale))
      const height = Math.max(1, Math.round(image.naturalHeight * scale))

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height

      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('Canvas indisponível')

      context.drawImage(image, 0, 0, width, height)
      const imageData = context.getImageData(0, 0, width, height)
      const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      })

      if (decoded?.data) {
        result = decoded.data
        status = 'success'
      } else {
        status = 'error'
        errorMessage =
          'Nenhum QR Code foi encontrado nesta imagem. Tente uma imagem mais nítida ou com o código mais centralizado.'
      }
    } catch {
      status = 'error'
      errorMessage = 'Não foi possível ler a imagem enviada.'
    } finally {
      URL.revokeObjectURL(objectUrl)
    }
  }

  function handleInputChange(event: Event) {
    const target = event.currentTarget as HTMLInputElement
    void handleFile(target.files?.[0])
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    isDragging = false
    void handleFile(event.dataTransfer?.files?.[0])
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault()
    isDragging = true
  }

  function handleDragLeave(event: DragEvent) {
    if (event.currentTarget === event.target) isDragging = false
  }

  function openFilePicker() {
    fileInput?.click()
  }

  async function pasteFromClipboard() {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.read) {
      errorMessage = 'Seu navegador não permite colar imagens diretamente. Use o seletor de arquivo.'
      status = 'error'
      return
    }

    try {
      const clipboardItems = await navigator.clipboard.read()
      for (const item of clipboardItems) {
        const imageType = item.types.find((type) => type.startsWith('image/'))
        if (imageType) {
          const blob = await item.getType(imageType)
          const extension = imageType.split('/')[1] ?? 'png'
          await handleFile(new File([blob], `area-de-transferencia.${extension}`, { type: imageType }))
          return
        }
      }
      errorMessage = 'Nenhuma imagem encontrada na área de transferência.'
      status = 'error'
    } catch {
      errorMessage = 'Não foi possível acessar a área de transferência.'
      status = 'error'
    }
  }

  async function copyResult() {
    if (!result || typeof navigator === 'undefined') return
    try {
      await navigator.clipboard.writeText(result)
      copied = true
      if (copyTimer) clearTimeout(copyTimer)
      copyTimer = setTimeout(() => {
        copied = false
      }, 1800)
    } catch {
      copied = false
    }
  }

  $effect(() => {
    if (typeof window === 'undefined') return

    function handlePaste(event: ClipboardEvent) {
      const items = event.clipboardData?.items
      if (!items) return

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (file) {
            event.preventDefault()
            void handleFile(file)
            return
          }
        }
      }
    }

    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  })
</script>

<div class="rounded-2xl border border-line bg-surface p-4 sm:rounded-3xl sm:p-6">
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h3 class="text-lg font-bold tracking-tight text-ink">Leitor de QR Code</h3>
      <p class="mt-1 text-sm text-muted">
        Arraste uma imagem, cole da área de transferência ou selecione um arquivo. A
        leitura acontece 100% no seu navegador.
      </p>
    </div>
    {#if status !== 'idle'}
      <button
        type="button"
        onclick={reset}
        class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted transition hover:text-ink"
      >
        <Icon name="rotate-ccw" size={13} />
        Nova imagem
      </button>
    {/if}
  </div>

  <input
    bind:this={fileInput}
    type="file"
    accept="image/*"
    class="hidden"
    onchange={handleInputChange}
  />

  <div class="mt-5">
    {#if status === 'success'}
      <div class="rounded-2xl border border-emerald-400/30 bg-emerald-500/5 p-5">
        <div class="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
          <span class="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10">
            <Icon name="check" size={16} strokeWidth={2.5} />
          </span>
          <div>
            <p class="text-sm font-semibold text-ink">QR Code lido com sucesso</p>
            <p class="text-[0.7rem] text-muted">{fileName}</p>
          </div>
        </div>

        <pre
          class="mt-4 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface p-4 font-mono text-sm leading-relaxed text-ink">{result}</pre>

        <div class="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onclick={copyResult}
            class="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-canvas transition hover:opacity-90"
          >
            <Icon name={copied ? 'check' : 'copy'} size={13} />
            {copied ? 'Copiado!' : 'Copiar conteúdo'}
          </button>
          {#if isLink}
            <a
              href={result.trim()}
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-indigo-400/50"
            >
              Abrir link
              <Icon name="arrow-up-right" size={13} />
            </a>
          {/if}
          <button
            type="button"
            onclick={openFilePicker}
            class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-muted transition hover:text-ink"
          >
            <Icon name="upload" size={13} />
            Ler outra imagem
          </button>
        </div>
      </div>
    {:else}
      <div
        role="button"
        tabindex="0"
        onclick={openFilePicker}
        onkeydown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            openFilePicker()
          }
        }}
        ondragover={handleDragOver}
        ondragleave={handleDragLeave}
        ondrop={handleDrop}
        class={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-10 text-center sm:px-6 sm:py-12 outline-none transition focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
          isDragging
            ? 'border-indigo-400 bg-indigo-500/10'
            : 'border-line bg-surface-2/40 hover:border-indigo-400/50 hover:bg-surface-2/70'
        }`}
      >
        <span
          class="flex size-14 items-center justify-center rounded-2xl border border-line bg-surface text-muted"
        >
          <Icon name={status === 'reading' ? 'image' : 'qr-code'} size={26} />
        </span>

        {#if status === 'reading'}
          <p class="mt-4 text-sm font-semibold text-ink">Lendo imagem...</p>
          <p class="mt-1 text-xs text-muted">{fileName}</p>
        {:else}
          <p class="mt-4 text-sm font-semibold text-ink">
            Arraste uma imagem com QR Code aqui
          </p>
          <p class="mt-1 text-xs text-muted">
            ou clique para selecionar um arquivo · você também pode colar com
            <kbd
              class="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[0.62rem]"
              >Ctrl/⌘ + V</kbd
            >
          </p>
          <span
            class="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-canvas"
          >
            <Icon name="upload" size={13} />
            Escolher imagem
          </span>
        {/if}
      </div>

      {#if status === 'error'}
        <div
          class="mt-4 flex items-start gap-3 rounded-2xl border border-rose-400/30 bg-rose-500/5 p-4"
          role="alert"
        >
          <span
            class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-500 dark:text-rose-400"
          >
            <Icon name="x" size={15} />
          </span>
          <div class="min-w-0">
            <p class="text-sm font-semibold text-ink">Não foi possível ler o QR Code</p>
            <p class="mt-0.5 text-xs leading-relaxed text-muted">{errorMessage}</p>
            <button
              type="button"
              onclick={pasteFromClipboard}
              class="mt-2 inline-flex items-center gap-1 text-xs font-medium text-muted underline-offset-2 transition hover:text-ink hover:underline"
            >
              Tentar colar da área de transferência
            </button>
          </div>
        </div>
      {/if}
    {/if}
  </div>
</div>
