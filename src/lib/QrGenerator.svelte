<script lang="ts">
  import { toCanvas } from 'qrcode'
  import {
    siGithub,
    siInstagram,
    siPix,
    siTelegram,
    siWhatsapp,
    siYoutube,
  } from 'simple-icons'
  import Icon from './Icon.svelte'
  import type { IconName } from './icons'
  import { t } from './i18n.svelte'
  import {
    buildEmailPayload,
    buildPhonePayload,
    buildPixPayload,
    buildTelegramPayload,
    buildWhatsAppPayload,
    buildWifiPayload,
    fixPixCrc,
    normalizePixRaw,
    normalizeUrl,
    validatePixPayload,
    type WifiSecurity,
  } from './qr'

  type QrType =
    | 'text'
    | 'url'
    | 'whatsapp'
    | 'telegram'
    | 'wifi'
    | 'pix'
    | 'email'
    | 'phone'

  type LogoId = 'none' | 'whatsapp' | 'youtube' | 'instagram' | 'telegram' | 'pix' | 'github'

  interface QrTypeOption {
    id: QrType
    labelKey: string
    icon: IconName
  }

  interface BrandLogo {
    id: Exclude<LogoId, 'none'>
    label: string
    icon: { path: string; hex: string }
  }

  interface QrTemplate {
    id: string
    name: string
    foreground: string
    background: string
    logo: LogoId
  }

  const qrTypes: QrTypeOption[] = [
    { id: 'text', labelKey: 'qrGenerator.typeText', icon: 'type' },
    { id: 'url', labelKey: 'qrGenerator.typeUrl', icon: 'link' },
    { id: 'whatsapp', labelKey: 'qrGenerator.typeWhatsapp', icon: 'message-circle' },
    { id: 'telegram', labelKey: 'qrGenerator.typeTelegram', icon: 'send' },
    { id: 'wifi', labelKey: 'qrGenerator.typeWifi', icon: 'wifi' },
    { id: 'pix', labelKey: 'qrGenerator.typePix', icon: 'banknote' },
    { id: 'email', labelKey: 'qrGenerator.typeEmail', icon: 'mail' },
    { id: 'phone', labelKey: 'qrGenerator.typePhone', icon: 'phone' },
  ]

  const brandLogos: BrandLogo[] = [
    { id: 'whatsapp', label: 'WhatsApp', icon: siWhatsapp },
    { id: 'youtube', label: 'YouTube', icon: siYoutube },
    { id: 'instagram', label: 'Instagram', icon: siInstagram },
    { id: 'telegram', label: 'Telegram', icon: siTelegram },
    { id: 'pix', label: 'Pix', icon: siPix },
    { id: 'github', label: 'GitHub', icon: siGithub },
  ]

  const templates: QrTemplate[] = [
    { id: 'default', name: '', foreground: '#000000', background: '#ffffff', logo: 'none' },
    { id: 'whatsapp', name: 'WhatsApp', foreground: '#128c7e', background: '#ffffff', logo: 'whatsapp' },
    { id: 'youtube', name: 'YouTube', foreground: '#ff0000', background: '#ffffff', logo: 'youtube' },
    { id: 'instagram', name: 'Instagram', foreground: '#c13584', background: '#ffffff', logo: 'instagram' },
    { id: 'telegram', name: 'Telegram', foreground: '#229ed9', background: '#ffffff', logo: 'telegram' },
    { id: 'pix', name: 'Pix', foreground: '#32bcad', background: '#ffffff', logo: 'pix' },
    { id: 'github', name: 'GitHub', foreground: '#181717', background: '#ffffff', logo: 'github' },
  ]

  const templateOptions = templates.map((template) => ({
    template,
    logo:
      template.logo === 'none'
        ? undefined
        : brandLogos.find((brand) => brand.id === template.logo),
  }))

  const inputClass =
    'w-full rounded-xl border border-line bg-canvas/60 px-3.5 py-2.5 text-base text-ink outline-none transition placeholder:text-muted/60 focus:border-indigo-400/60 focus:ring-2 focus:ring-indigo-400/15 sm:text-sm'
  const labelClass = 'mb-1.5 block text-xs font-semibold text-ink'

  let qrType = $state<QrType>('text')

  let text = $state('')
  let url = $state('')

  let whatsappPhone = $state('')
  let whatsappMessage = $state('')
  let telegramTarget = $state('')

  let wifiSsid = $state('')
  let wifiPassword = $state('')
  let wifiSecurity = $state<WifiSecurity>('WPA')
  let wifiHidden = $state(false)

  let pixInputMode = $state<'fields' | 'raw'>('fields')
  let pixRaw = $state('')
  let pixKey = $state('')
  let pixName = $state('')
  let pixCity = $state('')
  let pixAmount = $state('')
  let pixTxid = $state('')

  let emailTo = $state('')
  let emailSubject = $state('')
  let emailBody = $state('')

  let phone = $state('')

  let logo = $state<LogoId>('none')
  let errorLevel = $state<'L' | 'M' | 'Q' | 'H'>('M')
  let size = $state(320)
  let foreground = $state('#000000')
  let background = $state('#ffffff')

  let frameUrl = $state('')
  let frameName = $state('')
  let frameError = $state('')
  let frameInput: HTMLInputElement | undefined = $state()

  let canvasEl: HTMLCanvasElement | undefined = $state()
  let generated = $state(false)
  let renderError = $state('')
  let copied = $state(false)
  let copyTimer: ReturnType<typeof setTimeout> | undefined

  const payload = $derived.by(() => {
    switch (qrType) {
      case 'text':
        return text.trim()
      case 'url':
        return normalizeUrl(url)
      case 'whatsapp':
        return buildWhatsAppPayload({ phone: whatsappPhone, message: whatsappMessage })
      case 'telegram':
        return buildTelegramPayload(telegramTarget)
      case 'wifi':
        return buildWifiPayload({
          ssid: wifiSsid,
          password: wifiPassword,
          security: wifiSecurity,
          hidden: wifiHidden,
        })
      case 'pix':
        return pixInputMode === 'raw'
          ? normalizePixRaw(pixRaw)
          : buildPixPayload({
              key: pixKey,
              name: pixName,
              city: pixCity,
              amount: pixAmount,
              txid: pixTxid,
            })
      case 'email':
        return buildEmailPayload({ to: emailTo, subject: emailSubject, body: emailBody })
      case 'phone':
        return buildPhonePayload(phone)
    }
  })

  const pixValidation = $derived(
    qrType === 'pix' && payload ? validatePixPayload(payload) : null,
  )
  const canFixPixCrc = $derived(
    qrType === 'pix' && pixInputMode === 'raw' && Boolean(fixPixCrc(pixRaw)),
  )

  const activeTemplateId = $derived(
    templates.find(
      (template) =>
        template.foreground === foreground &&
        template.background === background &&
        template.logo === logo,
    )?.id ?? null,
  )

  function getBrandLogo(id: LogoId): BrandLogo | undefined {
    return brandLogos.find((item) => item.id === id)
  }

  function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('Falha ao carregar imagem'))
      image.src = src
    })
  }

  function logoDataUrl(icon: { path: string; hex: string }): string {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${icon.hex}" d="${icon.path}"/></svg>`
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  }

  function fixRawPixCrc() {
    const fixed = fixPixCrc(pixRaw)
    if (fixed) pixRaw = fixed
  }

  function applyTemplate(template: QrTemplate) {
    foreground = template.foreground
    background = template.background
    logo = template.logo
    if (template.logo !== 'none') errorLevel = 'H'
  }

  function setLogo(nextLogo: LogoId) {
    logo = nextLogo
    if (nextLogo !== 'none') errorLevel = 'H'
  }

  function handleFrameChange(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      frameError = t('qrGenerator.frameErrorNotImage')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        frameUrl = reader.result
        frameName = file.name
        frameError = ''
      }
    }
    reader.onerror = () => {
      frameError = t('qrGenerator.frameErrorLoad')
    }
    reader.readAsDataURL(file)
  }

  function removeFrame() {
    frameUrl = ''
    frameName = ''
    frameError = ''
    if (frameInput) frameInput.value = ''
  }

  $effect(() => {
    const data = payload
    const canvas = canvasEl
    const level = errorLevel
    const width = size
    const dark = foreground
    const light = background
    const logoId = logo
    const sideSource = frameUrl

    if (!canvas) return

    const targetCanvas = canvas
    let cancelled = false

    if (!data) {
      generated = false
      renderError = ''
      const context = targetCanvas.getContext('2d')
      if (context) context.clearRect(0, 0, targetCanvas.width, targetCanvas.height)
      return
    }

    async function render() {
      try {
        const qrCanvas = document.createElement('canvas')
        await toCanvas(qrCanvas, data, {
          width,
          margin: 4,
          errorCorrectionLevel: level,
          color: { dark, light },
        })

        const brand = logoId === 'none' ? undefined : getBrandLogo(logoId)
        const [logoImage, sideImage] = await Promise.all([
          brand ? loadImage(logoDataUrl(brand.icon)) : Promise.resolve(null),
          sideSource ? loadImage(sideSource) : Promise.resolve(null),
        ])

        if (cancelled) return

        let sideWidth = 0
        let sideHeight = 0
        if (sideImage) {
          const scale = Math.min(
            width / sideImage.naturalWidth,
            width / sideImage.naturalHeight,
          )
          sideWidth = Math.max(1, Math.round(sideImage.naturalWidth * scale))
          sideHeight = Math.max(1, Math.round(sideImage.naturalHeight * scale))
        }

        const gap = sideImage ? Math.round(width * 0.06) : 0
        const finalWidth = width + (sideImage ? gap + sideWidth : 0)
        const finalHeight = width

        targetCanvas.width = finalWidth
        targetCanvas.height = finalHeight

        const context = targetCanvas.getContext('2d')
        if (!context) throw new Error('Canvas indisponível')

        context.fillStyle = light
        context.fillRect(0, 0, finalWidth, finalHeight)
        context.drawImage(qrCanvas, 0, 0)

        if (logoImage) {
          const box = Math.round(width * 0.2)
          const padding = Math.round(box * 0.16)
          const x = Math.round((width - box) / 2)
          const y = Math.round((finalHeight - box) / 2)

          context.save()
          context.fillStyle = '#ffffff'
          context.beginPath()
          context.roundRect(x, y, box, box, Math.round(box * 0.22))
          context.fill()

          const inner = box - padding * 2
          context.drawImage(
            logoImage,
            Math.round(width / 2 - inner / 2),
            Math.round(finalHeight / 2 - inner / 2),
            inner,
            inner,
          )
          context.restore()
        }

        if (sideImage) {
          context.drawImage(
            sideImage,
            width + gap,
            Math.round((finalHeight - sideHeight) / 2),
            sideWidth,
            sideHeight,
          )
        }

        generated = true
        renderError = ''
      } catch (error: unknown) {
        if (cancelled) return
        generated = false
        renderError =
          error instanceof Error && /too long/i.test(error.message)
            ? t('qrGenerator.errorTooLong')
            : t('qrGenerator.errorGeneric')
      }
    }

    void render()

    return () => {
      cancelled = true
    }
  })

  async function copyPayload() {
    if (!payload || typeof navigator === 'undefined') return
    try {
      await navigator.clipboard.writeText(payload)
      copied = true
      if (copyTimer) clearTimeout(copyTimer)
      copyTimer = setTimeout(() => {
        copied = false
      }, 1800)
    } catch {
      copied = false
    }
  }

  function downloadPng() {
    if (!canvasEl || !payload || !generated) return
    const link = document.createElement('a')
    link.href = canvasEl.toDataURL('image/png')
    link.download = `qrcode-${qrType}.png`
    link.click()
  }
</script>

<div class="rounded-2xl border border-line bg-surface p-4 sm:rounded-3xl sm:p-6">
  <div>
    <h3 class="text-lg font-bold tracking-tight text-ink">{t('qrGenerator.heading')}</h3>
    <p class="mt-1 max-w-2xl text-sm text-muted">
      {t('qrGenerator.description')}
    </p>
  </div>

  <div class="mt-5 flex flex-wrap gap-1.5" role="group" aria-label={t('qrGenerator.typeAria')}>
    {#each qrTypes as type (type.id)}
      <button
        type="button"
        onclick={() => (qrType = type.id)}
        aria-pressed={qrType === type.id}
        class={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition sm:px-3.5 ${
          qrType === type.id
            ? 'border-transparent bg-ink text-canvas shadow-sm'
            : 'border-line bg-surface text-muted hover:border-indigo-400/40 hover:text-ink'
        }`}
      >
        <Icon name={type.icon} size={14} />
        {t(type.labelKey)}
      </button>
    {/each}
  </div>

  <div class="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
    <div class="min-w-0">
      <div class="space-y-4">
        {#if qrType === 'text'}
          <div>
            <label for="qr-text" class={labelClass}>{t('qrGenerator.textLabel')}</label>
            <textarea
              id="qr-text"
              bind:value={text}
              rows="5"
              placeholder={t('qrGenerator.textPlaceholder')}
              class={`${inputClass} resize-y`}
            ></textarea>
          </div>
        {:else if qrType === 'url'}
          <div>
            <label for="qr-url" class={labelClass}>URL</label>
            <input
              id="qr-url"
              bind:value={url}
              type="url"
              inputmode="url"
              placeholder={t('qrGenerator.urlPlaceholder')}
              class={inputClass}
              autocomplete="off"
            />
            <p class="mt-1.5 text-[0.7rem] text-muted">
              {t('qrGenerator.urlHintBefore')} <span class="font-mono">https://</span>{t('qrGenerator.urlHintAfter')}
            </p>
          </div>
        {:else if qrType === 'whatsapp'}
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label for="qr-whatsapp-phone" class={labelClass}>{t('qrGenerator.whatsappPhoneLabel')}</label>
              <input
                id="qr-whatsapp-phone"
                bind:value={whatsappPhone}
                type="tel"
                placeholder="+55 (11) 99999-9999"
                class={inputClass}
                autocomplete="off"
              />
              <p class="mt-1.5 text-[0.7rem] text-muted">
                {t('qrGenerator.whatsappPhoneHintBefore')}
                <span class="font-mono">wa.me</span>{t('qrGenerator.whatsappPhoneHintAfter')}
              </p>
            </div>
            <div class="sm:col-span-2">
              <label for="qr-whatsapp-message" class={labelClass}>{t('qrGenerator.whatsappMessageLabel')}</label>
              <textarea
                id="qr-whatsapp-message"
                bind:value={whatsappMessage}
                rows="3"
                placeholder={t('qrGenerator.whatsappMessagePlaceholder')}
                class={`${inputClass} resize-y`}
              ></textarea>
            </div>
          </div>
        {:else if qrType === 'telegram'}
          <div>
            <label for="qr-telegram" class={labelClass}>
              {t('qrGenerator.telegramLabel')}
            </label>
            <input
              id="qr-telegram"
              bind:value={telegramTarget}
              type="text"
              placeholder={t('qrGenerator.telegramPlaceholder')}
              class={inputClass}
              autocomplete="off"
              spellcheck="false"
            />
            <p class="mt-1.5 text-[0.7rem] text-muted">
              {t('qrGenerator.telegramHintBefore')} <span class="font-mono">@usuario</span>{t('qrGenerator.telegramHintAfter')}
            </p>
          </div>
        {:else if qrType === 'wifi'}
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label for="wifi-ssid" class={labelClass}>{t('qrGenerator.wifiSsidLabel')}</label>
              <input
                id="wifi-ssid"
                bind:value={wifiSsid}
                type="text"
                placeholder={t('qrGenerator.wifiSsidPlaceholder')}
                class={inputClass}
                autocomplete="off"
              />
            </div>
            <div>
              <label for="wifi-security" class={labelClass}>{t('qrGenerator.wifiSecurityLabel')}</label>
              <select id="wifi-security" bind:value={wifiSecurity} class={inputClass}>
                <option value="WPA">{t('qrGenerator.wifiSecurityWpa')}</option>
                <option value="WEP">{t('qrGenerator.wifiSecurityWep')}</option>
                <option value="nopass">{t('qrGenerator.wifiSecurityOpen')}</option>
              </select>
            </div>
            {#if wifiSecurity !== 'nopass'}
              <div class="sm:col-span-2">
                <label for="wifi-password" class={labelClass}>{t('qrGenerator.wifiPasswordLabel')}</label>
                <input
                  id="wifi-password"
                  bind:value={wifiPassword}
                  type="text"
                  placeholder={t('qrGenerator.wifiPasswordPlaceholder')}
                  class={inputClass}
                  autocomplete="off"
                  spellcheck="false"
                />
              </div>
            {/if}
            <label class="flex items-center gap-2 text-xs font-medium text-muted sm:col-span-2">
              <input
                type="checkbox"
                bind:checked={wifiHidden}
                class="size-4 rounded border-line accent-indigo-500"
              />
              {t('qrGenerator.wifiHidden')}
            </label>
          </div>
        {:else if qrType === 'pix'}
          <div>
            <div
              class="mb-4 inline-flex rounded-full border border-line bg-surface-2 p-1"
              role="group"
              aria-label={t('qrGenerator.pixModeAria')}
            >
              <button
                type="button"
                onclick={() => (pixInputMode = 'fields')}
                aria-pressed={pixInputMode === 'fields'}
                class={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  pixInputMode === 'fields'
                    ? 'bg-ink text-canvas shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {t('qrGenerator.pixModeFields')}
              </button>
              <button
                type="button"
                onclick={() => (pixInputMode = 'raw')}
                aria-pressed={pixInputMode === 'raw'}
                class={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  pixInputMode === 'raw'
                    ? 'bg-ink text-canvas shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {t('qrGenerator.pixModeRaw')}
              </button>
            </div>

            {#if pixInputMode === 'raw'}
              <div>
                <label for="pix-raw" class={labelClass}>{t('qrGenerator.pixRawLabel')}</label>
                <textarea
                  id="pix-raw"
                  bind:value={pixRaw}
                  rows="5"
                  spellcheck="false"
                  placeholder={t('qrGenerator.pixRawPlaceholder')}
                  class="w-full resize-y rounded-xl border border-line bg-canvas/60 px-3.5 py-2.5 font-mono text-base leading-relaxed text-ink outline-none transition placeholder:text-muted/60 focus:border-indigo-400/60 focus:ring-2 focus:ring-indigo-400/15 sm:text-xs"
                ></textarea>
                <p class="mt-1.5 text-[0.7rem] leading-relaxed text-muted">
                  {t('qrGenerator.pixRawHint')}
                </p>
                {#if pixRaw.trim() && pixValidation}
                  {#if pixValidation.valid}
                    <p
                      class="mt-2 flex items-start gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/5 px-3 py-2 text-[0.7rem] font-medium text-emerald-700 dark:text-emerald-300"
                    >
                      <Icon name="check" size={13} className="mt-px shrink-0" />
                      {t('qrGenerator.pixValid')}
                    </p>
                  {:else}
                    <div
                      class="mt-2 rounded-xl border border-amber-400/40 bg-amber-500/5 px-3 py-2.5 text-[0.7rem] leading-relaxed text-amber-800 dark:text-amber-200"
                      role="alert"
                    >
                      <p class="font-semibold">{t('qrGenerator.pixInvalid')}</p>
                      <p class="mt-0.5">{pixValidation.reason}</p>
                      {#if canFixPixCrc}
                        <button
                          type="button"
                          onclick={fixRawPixCrc}
                          class="mt-2 inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[0.7rem] font-semibold text-canvas transition hover:opacity-90"
                        >
                          <Icon name="rotate-ccw" size={12} />
                          {t('qrGenerator.pixRecalcCrc')}
                        </button>
                      {/if}
                    </div>
                  {/if}
                {/if}
              </div>
            {:else}
              <div class="grid gap-4 sm:grid-cols-2">
                <div class="sm:col-span-2">
                  <label for="pix-key" class={labelClass}>{t('qrGenerator.pixKeyLabel')}</label>
                  <input
                    id="pix-key"
                    bind:value={pixKey}
                    type="text"
                    placeholder={t('qrGenerator.pixKeyPlaceholder')}
                    class={inputClass}
                    autocomplete="off"
                    spellcheck="false"
                  />
                </div>
                <div>
                  <label for="pix-name" class={labelClass}>{t('qrGenerator.pixNameLabel')}</label>
                  <input
                    id="pix-name"
                    bind:value={pixName}
                    type="text"
                    placeholder={t('qrGenerator.pixNamePlaceholder')}
                    class={inputClass}
                    autocomplete="off"
                  />
                </div>
                <div>
                  <label for="pix-city" class={labelClass}>{t('qrGenerator.pixCityLabel')}</label>
                  <input
                    id="pix-city"
                    bind:value={pixCity}
                    type="text"
                    placeholder="BRASILIA"
                    class={inputClass}
                    autocomplete="off"
                  />
                </div>
                <div>
                  <label for="pix-amount" class={labelClass}>{t('qrGenerator.pixAmountLabel')}</label>
                  <input
                    id="pix-amount"
                    bind:value={pixAmount}
                    type="text"
                    inputmode="decimal"
                    placeholder={t('qrGenerator.pixAmountPlaceholder')}
                    class={inputClass}
                    autocomplete="off"
                  />
                </div>
                <div>
                  <label for="pix-txid" class={labelClass}>{t('qrGenerator.pixTxidLabel')}</label>
                  <input
                    id="pix-txid"
                    bind:value={pixTxid}
                    type="text"
                    placeholder={t('qrGenerator.pixTxidPlaceholder')}
                    class={inputClass}
                    autocomplete="off"
                    spellcheck="false"
                  />
                </div>
                <p class="text-[0.7rem] leading-relaxed text-muted sm:col-span-2">
                  {t('qrGenerator.pixFieldsHintBefore')}
                  <span class="font-mono">br.gov.bcb.pix</span>{t('qrGenerator.pixFieldsHintAfter')}
                </p>
              </div>
            {/if}
          </div>
        {:else if qrType === 'email'}
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label for="email-to" class={labelClass}>{t('qrGenerator.emailToLabel')}</label>
              <input
                id="email-to"
                bind:value={emailTo}
                type="email"
                placeholder={t('qrGenerator.emailToPlaceholder')}
                class={inputClass}
                autocomplete="off"
                spellcheck="false"
              />
            </div>
            <div class="sm:col-span-2">
              <label for="email-subject" class={labelClass}>{t('qrGenerator.emailSubjectLabel')}</label>
              <input
                id="email-subject"
                bind:value={emailSubject}
                type="text"
                placeholder={t('qrGenerator.emailSubjectPlaceholder')}
                class={inputClass}
                autocomplete="off"
              />
            </div>
            <div class="sm:col-span-2">
              <label for="email-body" class={labelClass}>{t('qrGenerator.emailBodyLabel')}</label>
              <textarea
                id="email-body"
                bind:value={emailBody}
                rows="3"
                placeholder={t('qrGenerator.emailBodyPlaceholder')}
                class={`${inputClass} resize-y`}
              ></textarea>
            </div>
          </div>
        {:else}
          <div>
            <label for="qr-phone" class={labelClass}>{t('qrGenerator.phoneLabel')}</label>
            <input
              id="qr-phone"
              bind:value={phone}
              type="tel"
              placeholder={t('qrGenerator.phonePlaceholder')}
              class={inputClass}
              autocomplete="off"
            />
            <p class="mt-1.5 text-[0.7rem] text-muted">
              {t('qrGenerator.phoneHint')}
            </p>
          </div>
        {/if}
      </div>

      <!-- Personalização -->
      <div class="mt-6 border-t border-line pt-5">
        <p class="text-sm font-semibold text-ink">{t('qrGenerator.customizeTitle')}</p>
        <p class="mt-1 text-xs leading-relaxed text-muted">
          {t('qrGenerator.customizeDesc')}
        </p>

        <div class="mt-3 flex flex-wrap gap-1.5">
          {#each templateOptions as { template, logo: templateLogo } (template.id)}
            <button
              type="button"
              onclick={() => applyTemplate(template)}
              aria-pressed={activeTemplateId === template.id}
              class={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                activeTemplateId === template.id
                  ? 'border-indigo-400/60 bg-indigo-500/10 text-ink'
                  : 'border-line bg-surface text-muted hover:border-indigo-400/40 hover:text-ink'
              }`}
            >
              <span
                class="flex size-5 items-center justify-center rounded-full border"
                style={`background: ${template.background}; color: ${template.foreground}; border-color: ${template.foreground}55`}
              >
                {#if templateLogo}
                  <svg viewBox="0 0 24 24" class="size-3" aria-hidden="true">
                    <path fill="currentColor" d={templateLogo.icon.path} />
                  </svg>
                {:else}
                  <span
                    class="size-1.5 rounded-full"
                    style={`background: ${template.foreground}`}
                  ></span>
                {/if}
              </span>
              {template.id === 'default' ? t('qrGenerator.templateDefault') : template.name}
            </button>
          {/each}
        </div>

        <div class="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label for="qr-logo" class={labelClass}>{t('qrGenerator.logoLabel')}</label>
            <select
              id="qr-logo"
              value={logo}
              onchange={(event) =>
                setLogo((event.currentTarget as HTMLSelectElement).value as LogoId)}
              class={inputClass}
            >
              <option value="none">{t('qrGenerator.logoNone')}</option>
              {#each brandLogos as brand (brand.id)}
                <option value={brand.id}>{brand.label}</option>
              {/each}
            </select>
            <p class="mt-1.5 text-[0.7rem] text-muted">
              {t('qrGenerator.logoHint')}
            </p>
          </div>

          <div>
            <span class={labelClass}>{t('qrGenerator.frameLabel')}</span>
            <input
              bind:this={frameInput}
              type="file"
              accept="image/*"
              class="hidden"
              onchange={handleFrameChange}
            />
            {#if frameUrl}
              <div class="flex items-center gap-2 rounded-xl border border-line bg-canvas/60 px-3 py-2">
                <img
                  src={frameUrl}
                  alt={t('qrGenerator.framePreviewAlt')}
                  class="size-9 rounded-lg border border-line object-cover"
                />
                <span class="min-w-0 flex-1 truncate text-xs text-ink">{frameName}</span>
                <button
                  type="button"
                  onclick={removeFrame}
                  class="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink"
                  aria-label={t('qrGenerator.removeFrame')}
                >
                  <Icon name="x" size={13} />
                </button>
              </div>
            {:else}
              <button
                type="button"
                onclick={() => frameInput?.click()}
                class="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-canvas/60 px-3 py-2.5 text-xs font-medium text-muted transition hover:border-indigo-400/50 hover:text-ink"
              >
                <Icon name="upload" size={14} />
                {t('qrGenerator.uploadImage')}
              </button>
            {/if}
            {#if frameError}
              <p class="mt-1.5 text-[0.7rem] text-rose-500 dark:text-rose-400">{frameError}</p>
            {/if}
            <p class="mt-1.5 text-[0.7rem] leading-relaxed text-muted">
              {t('qrGenerator.frameHint')}
            </p>
          </div>
        </div>
      </div>

      <div class="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label for="qr-level" class={labelClass}>{t('qrGenerator.errorLevelLabel')}</label>
          <select id="qr-level" bind:value={errorLevel} class={inputClass}>
            <option value="L">{t('qrGenerator.errorLevelLow')}</option>
            <option value="M">{t('qrGenerator.errorLevelMedium')}</option>
            <option value="Q">{t('qrGenerator.errorLevelHigh')}</option>
            <option value="H">{t('qrGenerator.errorLevelMax')}</option>
          </select>
        </div>
        <div>
          <label for="qr-size" class={labelClass}>{t('qrGenerator.sizeLabel')}</label>
          <select id="qr-size" bind:value={size} class={inputClass}>
            <option value={256}>256 × 256</option>
            <option value={320}>320 × 320</option>
            <option value={512}>512 × 512</option>
          </select>
        </div>
        <div>
          <label for="qr-fg" class={labelClass}>{t('qrGenerator.foregroundLabel')}</label>
          <input
            id="qr-fg"
            type="color"
            bind:value={foreground}
            class="h-[2.6rem] w-full cursor-pointer rounded-xl border border-line bg-canvas/60 p-1"
          />
        </div>
        <div>
          <label for="qr-bg" class={labelClass}>{t('qrGenerator.backgroundLabel')}</label>
          <input
            id="qr-bg"
            type="color"
            bind:value={background}
            class="h-[2.6rem] w-full cursor-pointer rounded-xl border border-line bg-canvas/60 p-1"
          />
        </div>
      </div>
    </div>

    <div
      class="order-first mx-auto w-full max-w-sm lg:order-none lg:sticky lg:top-24 lg:max-w-none lg:self-start"
    >
      <div class="rounded-2xl border border-line bg-surface-2/40 p-4">
        <div
          class="relative flex min-h-[220px] w-full items-center justify-center overflow-hidden rounded-xl border border-line bg-surface p-3"
        >
          <canvas
            bind:this={canvasEl}
            class={payload && generated
              ? 'block h-auto w-full max-w-full rounded-lg'
              : 'hidden'}
            aria-label={t('qrGenerator.canvasAria')}
          ></canvas>

          {#if !payload}
            <div
              class="flex aspect-square w-full flex-col items-center justify-center px-6 text-center text-muted"
            >
              <span
                class="flex size-14 items-center justify-center rounded-2xl border border-line bg-surface"
              >
                <Icon name="qr-code" size={26} />
              </span>
              <p class="mt-3 text-sm font-medium text-ink">{t('qrGenerator.emptyTitle')}</p>
              <p class="mt-1 text-xs leading-relaxed">
                {t('qrGenerator.emptyDesc')}
              </p>
            </div>
          {:else if renderError}
            <div
              class="flex aspect-square w-full flex-col items-center justify-center px-6 text-center"
              role="alert"
            >
              <span
                class="flex size-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500 dark:text-rose-400"
              >
                <Icon name="x" size={20} />
              </span>
              <p class="mt-3 text-xs leading-relaxed text-muted">{renderError}</p>
            </div>
          {:else if !generated}
            <div class="flex aspect-square w-full items-center justify-center">
              <p class="text-xs text-muted">{t('qrGenerator.generating')}</p>
            </div>
          {/if}
        </div>

        <div class="mt-4 space-y-2">
          <button
            type="button"
            onclick={downloadPng}
            disabled={!payload || !generated}
            class="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-ink px-3.5 py-2.5 text-xs font-semibold text-canvas transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon name="download" size={14} />
            {t('qrGenerator.downloadPng')}
          </button>
          <button
            type="button"
            onclick={copyPayload}
            disabled={!payload}
            class="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink transition hover:border-indigo-400/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon name={copied ? 'check' : 'copy'} size={14} />
            {copied
              ? t('common.copied')
              : qrType === 'pix'
                ? t('qrGenerator.copyPix')
                : t('common.copyContent')}
          </button>
        </div>

        {#if payload}
          <div class="mt-4">
            <p class="mb-1.5 text-[0.68rem] font-semibold uppercase tracking-wider text-muted">
              {qrType === 'pix' ? t('qrGenerator.pixModeRaw') : t('qrGenerator.encodedContent')}
            </p>
            <pre
              class="max-h-28 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface p-3 font-mono text-[0.68rem] leading-relaxed text-muted">{payload}</pre>
          </div>
        {/if}
      </div>
    </div>
  </div>
</div>
