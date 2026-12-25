<script lang="ts">
  import { tick } from 'svelte'
  import { tools } from './lib/data/tools'
  import {
    categories,
    categoryCounts,
    categoryMap,
    TOTAL_CATEGORIES,
    TOTAL_TOOLS,
    type CategoryMeta,
  } from './lib/categories'
  import { getNeedCount, getNeedTools, needs, type Need } from './lib/needs'
  import { scoreTool, tokenize } from './lib/search'
  import Icon from './lib/Icon.svelte'
  import ToolCard from './lib/ToolCard.svelte'

  type View = 'explore' | 'needs'

  const baseUrl = import.meta.env.BASE_URL

  interface QuickLink {
    label: string
    type: 'category' | 'query'
    value: string
  }

  const PREVIEW_LIMIT = 6

  const quickLinks: QuickLink[] = [
    { label: 'Gerar CPF/CNPJ', type: 'query', value: 'CPF' },
    { label: 'IA para código', type: 'category', value: 'IA para Código' },
    { label: 'Hospedar projeto', type: 'category', value: 'Hospedagem' },
    { label: 'Testar APIs', type: 'query', value: 'API' },
    { label: 'Fontes monoespaçadas', type: 'query', value: 'monoespaçada' },
    { label: 'Jogos para aprender', type: 'category', value: 'Jogos' },
  ]

  function getInitialTheme(): 'dark' | 'light' {
    if (typeof document === 'undefined') return 'dark'
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  }

  let view = $state<View>('explore')
  let category = $state('all')
  let query = $state('')
  let theme = $state<'dark' | 'light'>(getInitialTheme())
  let selectedNeedId = $state<string | null>(needs[0]?.id ?? null)
  let expandedCategories = $state<string[]>([])

  let searchInput: HTMLInputElement | undefined = $state()
  let catalogEl: HTMLDivElement | undefined = $state()
  let needsEl: HTMLDivElement | undefined = $state()
  let needResultsEl: HTMLDivElement | undefined = $state()
  let hasAutoScrolledForQuery = false

  const tokens = $derived(tokenize(query))
  const isSearching = $derived(tokens.length > 0)
  const activeCategory = $derived(
    category === 'all' ? null : (categoryMap[category] ?? null),
  )
  const hasFilters = $derived(isSearching || category !== 'all')

  const filteredTools = $derived.by(() => {
    const inCategory =
      category === 'all' ? tools : tools.filter((tool) => tool.category === category)

    if (tokens.length === 0) return inCategory

    return inCategory
      .map((tool, index) => ({ tool, index, score: scoreTool(tool, tokens) }))
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map((entry) => entry.tool)
  })

  const groupedTools = $derived.by(() => {
    if (isSearching) return [] as { meta: CategoryMeta; tools: typeof tools }[]

    if (category !== 'all') {
      const meta = categoryMap[category]
      return meta ? [{ meta, tools: filteredTools }] : []
    }

    return categories
      .map((meta) => ({
        meta,
        tools: filteredTools.filter((tool) => tool.category === meta.name),
      }))
      .filter((group) => group.tools.length > 0)
  })

  const selectedNeed = $derived<Need | null>(
    needs.find((need) => need.id === selectedNeedId) ?? needs[0] ?? null,
  )
  const selectedNeedTools = $derived(selectedNeed ? getNeedTools(selectedNeed) : [])
  const selectedNeedMeta = $derived(
    selectedNeed ? (categoryMap[selectedNeed.category] ?? null) : null,
  )

  const groupedSections = $derived(
    groupedTools.map((group) => {
      const isExpanded = expandedCategories.includes(group.meta.name)
      const showAll = category !== 'all' || isExpanded
      return {
        meta: group.meta,
        tools: group.tools,
        isExpanded,
        visibleTools: showAll ? group.tools : group.tools.slice(0, PREVIEW_LIMIT),
      }
    }),
  )

  const needCards = $derived(
    needs.map((need) => ({
      need,
      meta: categoryMap[need.category],
      count: getNeedCount(need),
      active: selectedNeed?.id === need.id,
    })),
  )

  $effect(() => {
    if (typeof document === 'undefined') return
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem('fordev-theme', theme)
    } catch {
      // localStorage unavailable (e.g. restricted private mode)
    }
  })

  $effect(() => {
    function handleKeydown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      const isTyping =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)

      const isShortcut =
        (event.key === '/' && !isTyping) ||
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')

      if (isShortcut) {
        event.preventDefault()
        view = 'explore'
        searchInput?.focus()
        searchInput?.select()
        return
      }

      if (event.key === 'Escape' && target === searchInput) {
        if (query) {
          query = ''
          hasAutoScrolledForQuery = false
        } else {
          searchInput?.blur()
        }
      }
    }

    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  })

  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark'
  }

  async function scrollToCatalog() {
    await tick()
    catalogEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function setView(nextView: View) {
    view = nextView
    if (nextView === 'needs') {
      query = ''
      hasAutoScrolledForQuery = false
    }
    await tick()
    if (nextView === 'needs') {
      needsEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      catalogEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  function handleLogoClick(event: MouseEvent) {
    event.preventDefault()
    view = 'explore'
    category = 'all'
    query = ''
    hasAutoScrolledForQuery = false
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function scrollToResultsOnEnter(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      ;(event.currentTarget as HTMLInputElement).blur()
      void scrollToCatalog()
    }
  }

  function setCategory(name: string, shouldScroll = true) {
    category = name
    view = 'explore'
    if (shouldScroll) void scrollToCatalog()
  }

  function clearSearch() {
    query = ''
    hasAutoScrolledForQuery = false
    searchInput?.focus()
  }

  function clearFilters() {
    query = ''
    category = 'all'
    hasAutoScrolledForQuery = false
  }

  function handleSearchInput(event: Event) {
    const value = (event.currentTarget as HTMLInputElement).value
    if (view === 'needs' && value.trim().length > 0) {
      view = 'explore'
      category = 'all'
    }

    if (value.trim().length === 0) {
      hasAutoScrolledForQuery = false
    } else if (!hasAutoScrolledForQuery && typeof window !== 'undefined') {
      hasAutoScrolledForQuery = true
      // On desktop, scroll to results as soon as the first character is typed.
      if (window.innerWidth >= 1024) void scrollToCatalog()
    }
  }

  function applyQuickLink(link: QuickLink) {
    view = 'explore'
    if (link.type === 'category') {
      category = link.value
      query = ''
      hasAutoScrolledForQuery = false
    } else {
      category = 'all'
      query = link.value
      hasAutoScrolledForQuery = true
    }
    void scrollToCatalog()
  }

  function toggleCategoryExpand(name: string) {
    expandedCategories = expandedCategories.includes(name)
      ? expandedCategories.filter((item) => item !== name)
      : [...expandedCategories, name]
  }

  async function selectNeed(id: string) {
    selectedNeedId = id
    await tick()
    needResultsEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function openCategoryFromNeed() {
    if (!selectedNeed) return
    view = 'explore'
    query = ''
    category = selectedNeed.category
    void scrollToCatalog()
  }
</script>

<div class="flex min-h-screen flex-col">
  <header class="sticky top-0 z-40 border-b border-line/70 bg-canvas/80 backdrop-blur-xl">
    <div
      class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8"
    >
      <a
        href={baseUrl}
        onclick={handleLogoClick}
        class="group flex items-center gap-2.5"
        aria-label="ForDev — voltar ao início"
      >
        <span
          class="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 text-white shadow-lg shadow-indigo-500/25 transition-transform group-hover:scale-105"
        >
          <Icon name="code" size={18} strokeWidth={2.5} />
        </span>
        <span class="text-lg font-extrabold tracking-tight text-ink">
          For<span
            class="bg-gradient-to-r from-indigo-500 to-violet-500 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400"
            >Dev</span
          >
        </span>
      </a>

      <nav
        class="flex items-center gap-1 rounded-full border border-line bg-surface/80 p-1 shadow-sm backdrop-blur"
        aria-label="Navegação principal"
      >
        <button
          type="button"
          onclick={() => setView('explore')}
          aria-pressed={view === 'explore'}
          aria-label="Explorar ferramentas"
          title="Explorar ferramentas"
          class={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition sm:px-3.5 ${
            view === 'explore'
              ? 'bg-ink text-canvas shadow-sm'
              : 'text-muted hover:text-ink'
          }`}
        >
          <Icon name="grid" size={14} />
          <span class="hidden sm:inline">Explorar</span>
        </button>
        <button
          type="button"
          onclick={() => setView('needs')}
          aria-pressed={view === 'needs'}
          aria-label="Encontrar por necessidade"
          title="Encontrar por necessidade"
          class={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition sm:px-3.5 ${
            view === 'needs'
              ? 'bg-ink text-canvas shadow-sm'
              : 'text-muted hover:text-ink'
          }`}
        >
          <Icon name="compass" size={14} />
          <span class="hidden sm:inline">Por necessidade</span>
        </button>
      </nav>

      <button
        type="button"
        onclick={toggleTheme}
        class="flex size-9 items-center justify-center rounded-xl border border-line bg-surface text-muted transition hover:border-indigo-400/50 hover:text-ink"
        aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
        title={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
      >
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
      </button>
    </div>
  </header>

  <div class="flex-1">
    <section class="relative overflow-hidden border-b border-line/60">
      <div class="hero-grid pointer-events-none absolute inset-0" aria-hidden="true"></div>
      <div class="hero-glow-1 pointer-events-none absolute" aria-hidden="true"></div>
      <div class="hero-glow-2 pointer-events-none absolute" aria-hidden="true"></div>

      <div
        class="relative mx-auto max-w-7xl px-4 pb-14 pt-16 sm:px-6 sm:pb-16 sm:pt-20 lg:px-8 lg:pb-20 lg:pt-24"
      >
        <div class="mx-auto max-w-5xl text-center">
          <div
            class="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3.5 py-1.5 text-xs font-medium text-muted shadow-sm backdrop-blur"
          >
            <span class="relative flex size-2">
              <span
                class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-70"
              ></span>
              <span class="relative inline-flex size-2 rounded-full bg-emerald-400"></span>
            </span>
            {TOTAL_TOOLS} ferramentas · {TOTAL_CATEGORIES} categorias · curadoria para devs
          </div>

          <h1
            class="mx-auto max-w-3xl text-balance text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-6xl"
          >
            Encontre a ferramenta certa
            <span
              class="block bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 bg-clip-text text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-cyan-300 sm:inline"
              >em segundos.</span
            >
          </h1>

          <p class="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted sm:text-lg">
            Uma coleção curada de ferramentas e recursos para desenvolvedores — de IA
            para código a fontes, hospedagem, bancos de dados e APIs.
          </p>

          <div class="relative mx-auto mt-8 max-w-2xl">
            <div
              class="absolute -inset-1 rounded-[1.35rem] bg-gradient-to-r from-indigo-500/25 via-violet-500/25 to-cyan-400/25 opacity-70 blur-xl transition-opacity focus-within:opacity-100"
              aria-hidden="true"
            ></div>
            <div
              class="relative flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-xl shadow-black/5 transition-colors focus-within:border-indigo-400/60 dark:shadow-black/30 sm:px-5 sm:py-3.5"
            >
              <Icon name="search" size={20} className="shrink-0 text-muted" />
              <input
                bind:this={searchInput}
                bind:value={query}
                oninput={handleSearchInput}
                onkeydown={scrollToResultsOnEnter}
                type="search"
                placeholder="Buscar ferramenta ou categoria..."
                class="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted/70 [&::-webkit-search-cancel-button]:hidden"
                aria-label="Buscar ferramentas"
                autocomplete="off"
                spellcheck="false"
              />
              {#if query}
                <button
                  type="button"
                  onclick={clearSearch}
                  class="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink"
                  aria-label="Limpar busca"
                >
                  <Icon name="x" size={16} />
                </button>
              {:else}
                <kbd
                  class="hidden h-7 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-2 px-2.5 font-mono text-xs font-medium text-muted sm:inline-flex"
                  title="Pressione / para buscar"
                >
                  /
                </kbd>
              {/if}
            </div>
          </div>

          <div class="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs sm:text-[0.8rem]">
            <span class="mr-1 text-muted/80">Tente buscar:</span>
            {#each quickLinks as link (link.label)}
              <button
                type="button"
                onclick={() => applyQuickLink(link)}
                class="rounded-full border border-line bg-surface/70 px-3 py-1.5 font-medium text-muted transition hover:border-indigo-400/40 hover:bg-surface hover:text-ink"
              >
                {link.label}
              </button>
            {/each}
          </div>
        </div>
      </div>
    </section>

    <main class="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      {#if view === 'explore'}
        <div bind:this={catalogEl} class="scroll-mt-24">
          <!-- Category filters on mobile -->
          <div class="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar lg:hidden">
            <button
              type="button"
              onclick={() => setCategory('all')}
              aria-pressed={category === 'all'}
              class={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                category === 'all'
                  ? 'border-transparent bg-ink font-semibold text-canvas'
                  : 'border-line bg-surface text-muted'
              }`}
            >
              Todas ({TOTAL_TOOLS})
            </button>
            {#each categories as cat (cat.name)}
              <button
                type="button"
                onclick={() => setCategory(cat.name)}
                aria-pressed={category === cat.name}
                style={`--cat: ${cat.color}`}
                class={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  category === cat.name
                    ? 'border-[color-mix(in_srgb,var(--cat)_50%,transparent)] bg-[color-mix(in_srgb,var(--cat)_18%,transparent)] font-semibold text-ink'
                    : 'border-line bg-surface text-muted'
                }`}
              >
                <span class="size-1.5 rounded-full" style={`background: ${cat.color}`}></span>
                {cat.name} ({categoryCounts[cat.name]})
              </button>
            {/each}
          </div>

          <div class="grid gap-8 lg:grid-cols-[276px_minmax(0,1fr)]">
            <!-- Sidebar desktop -->
            <aside class="hidden lg:block">
              <div class="sticky top-24 space-y-4">
                <nav
                  class="rounded-2xl border border-line bg-surface p-3"
                  aria-label="Filtrar por categoria"
                >
                  <p
                    class="px-3 pb-2 pt-1 text-[0.68rem] font-semibold uppercase tracking-wider text-muted"
                  >
                    Categorias
                  </p>
                  <ul class="space-y-1">
                    <li>
                      <button
                        type="button"
                        onclick={() => setCategory('all')}
                        aria-pressed={category === 'all'}
                        class={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition ${
                          category === 'all'
                            ? 'bg-indigo-500/10 font-semibold text-indigo-600 dark:text-indigo-300'
                            : 'text-muted hover:bg-surface-2 hover:text-ink'
                        }`}
                      >
                        <Icon name="grid" size={16} className="shrink-0" />
                        <span class="flex-1 truncate">Todas as ferramentas</span>
                        <span
                          class="shrink-0 rounded-md bg-surface-2 px-1.5 py-0.5 text-[0.68rem] font-medium text-muted"
                          >{TOTAL_TOOLS}</span
                        >
                      </button>
                    </li>
                    {#each categories as cat (cat.name)}
                      <li>
                        <button
                          type="button"
                          onclick={() => setCategory(cat.name)}
                          aria-pressed={category === cat.name}
                          style={`--cat: ${cat.color}`}
                          class={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition ${
                            category === cat.name
                              ? 'bg-[color-mix(in_srgb,var(--cat)_14%,transparent)] font-semibold text-ink'
                              : 'text-muted hover:bg-surface-2 hover:text-ink'
                          }`}
                        >
                          <span style={`color: ${cat.color}`} class="shrink-0">
                            <Icon name={cat.icon} size={16} />
                          </span>
                          <span class="flex-1 truncate">{cat.name}</span>
                          <span
                            class="shrink-0 rounded-md bg-surface-2 px-1.5 py-0.5 text-[0.68rem] font-medium text-muted"
                            >{categoryCounts[cat.name]}</span
                          >
                        </button>
                      </li>
                    {/each}
                  </ul>
                </nav>

                <div
                  class="rounded-2xl border border-line bg-gradient-to-br from-indigo-500/10 via-violet-500/5 to-cyan-400/10 p-4"
                >
                  <div class="flex items-center gap-2">
                    <Icon name="lightbulb" size={16} className="text-indigo-500 dark:text-indigo-300" />
                    <p class="text-sm font-semibold text-ink">Não sabe o que procura?</p>
                  </div>
                  <p class="mt-1.5 text-xs leading-relaxed text-muted">
                    Escolha um objetivo e veja ferramentas recomendadas para cada
                    necessidade.
                  </p>
                  <button
                    type="button"
                    onclick={() => setView('needs')}
                    class="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-3 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:opacity-90"
                  >
                    Encontrar por necessidade
                    <Icon name="arrow-right" size={13} />
                  </button>
                </div>
              </div>
            </aside>

            <!-- Tool list -->
            <div class="min-w-0">
              <div
                class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div class="flex flex-wrap items-center gap-2" aria-live="polite">
                  {#if isSearching}
                    <p class="text-sm text-muted">
                      <span class="font-semibold text-ink">{filteredTools.length}</span>
                      {filteredTools.length === 1 ? 'resultado' : 'resultados'} para
                      <span class="font-medium text-ink">“{query.trim()}”</span>
                    </p>
                  {:else if activeCategory}
                    <p class="text-sm text-muted">
                      <span class="font-semibold text-ink">{filteredTools.length}</span>
                      {filteredTools.length === 1 ? 'ferramenta' : 'ferramentas'} em
                      <span class="font-medium text-ink">{activeCategory.name}</span>
                    </p>
                  {:else}
                    <p class="text-sm text-muted">
                      <span class="font-semibold text-ink">{TOTAL_TOOLS}</span> ferramentas em
                      <span class="font-semibold text-ink">{TOTAL_CATEGORIES}</span> categorias
                    </p>
                  {/if}
                </div>

                {#if hasFilters}
                  <button
                    type="button"
                    onclick={clearFilters}
                    class="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted transition hover:border-line hover:text-ink sm:self-auto"
                  >
                    <Icon name="x" size={13} />
                    Limpar filtros
                  </button>
                {/if}
              </div>

              {#if isSearching && (query.trim() !== '' || activeCategory)}
                <div class="mb-5 flex flex-wrap items-center gap-2">
                  {#if isSearching}
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface py-1 pl-3 pr-1.5 text-xs text-muted"
                    >
                      Busca:
                      <strong class="font-semibold text-ink">{query.trim()}</strong>
                      <button
                        type="button"
                        onclick={clearSearch}
                        class="flex size-5 items-center justify-center rounded-full transition hover:bg-surface-2 hover:text-ink"
                        aria-label="Remover busca"
                      >
                        <Icon name="x" size={12} />
                      </button>
                    </span>
                  {/if}
                  {#if activeCategory}
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface py-1 pl-3 pr-1.5 text-xs text-muted"
                      style={`--cat: ${activeCategory.color}`}
                    >
                      Categoria:
                      <strong class="font-semibold text-ink">{activeCategory.name}</strong>
                      <button
                        type="button"
                        onclick={() => setCategory('all', false)}
                        class="flex size-5 items-center justify-center rounded-full transition hover:bg-surface-2 hover:text-ink"
                        aria-label="Remover filtro de categoria"
                      >
                        <Icon name="x" size={12} />
                      </button>
                    </span>
                  {/if}
                </div>
              {/if}

              {#if isSearching}
                {#if filteredTools.length > 0}
                  <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {#each filteredTools as tool (tool.id)}
                      <ToolCard {tool} {tokens} />
                    {/each}
                  </div>
                {:else}
                  <div
                    class="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-surface/50 px-6 py-16 text-center"
                  >
                    <div
                      class="flex size-14 items-center justify-center rounded-2xl bg-surface-2 text-muted"
                    >
                      <Icon name="search" size={24} />
                    </div>
                    <h2 class="mt-4 text-lg font-semibold text-ink">
                      Nenhuma ferramenta encontrada
                    </h2>
                    <p class="mt-1 max-w-md text-sm leading-relaxed text-muted">
                      Não encontramos resultados para
                      <span class="font-medium text-ink">“{query.trim()}”</span>
                      {#if activeCategory}em {activeCategory.name}{/if}. Tente outro termo ou
                      explore as sugestões abaixo.
                    </p>
                    <div class="mt-5 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onclick={clearFilters}
                        class="rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-canvas transition hover:opacity-90"
                      >
                        Limpar filtros
                      </button>
                      {#each quickLinks.slice(0, 3) as link (link.label)}
                        <button
                          type="button"
                          onclick={() => applyQuickLink(link)}
                          class="rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-medium text-muted transition hover:text-ink"
                        >
                          {link.label}
                        </button>
                      {/each}
                    </div>
                  </div>
                {/if}
              {:else}
                <div class="space-y-12">
                  {#each groupedSections as group (group.meta.name)}
                    <section style={`--cat: ${group.meta.color}`} class="scroll-mt-24">
                      <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
                        <div class="flex items-start gap-3.5">
                          <span
                            class="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-2xl border border-[color-mix(in_srgb,var(--cat)_25%,transparent)] bg-[color-mix(in_srgb,var(--cat)_12%,transparent)] text-[var(--cat)]"
                          >
                            <Icon name={group.meta.icon} size={22} />
                          </span>
                          <div>
                            <div class="flex flex-wrap items-center gap-2">
                              <h2 class="text-xl font-bold tracking-tight text-ink">
                                {group.meta.name}
                              </h2>
                              <span
                                class="inline-flex items-center rounded-full border border-line bg-surface px-2 py-0.5 text-[0.7rem] font-semibold text-muted"
                                >{group.tools.length}</span
                              >
                            </div>
                            <p class="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                              {group.meta.description}
                            </p>
                          </div>
                        </div>

                        {#if category === 'all' && group.tools.length > PREVIEW_LIMIT}
                          <button
                            type="button"
                            onclick={() => toggleCategoryExpand(group.meta.name)}
                            aria-expanded={group.isExpanded}
                            class="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted transition hover:border-[color-mix(in_srgb,var(--cat)_45%,transparent)] hover:text-ink"
                          >
                            {group.isExpanded
                              ? 'Mostrar menos'
                              : `Ver todas (${group.tools.length})`}
                            <Icon
                              name="chevron-down"
                              size={14}
                              className={`transition-transform ${group.isExpanded ? 'rotate-180' : ''}`}
                            />
                          </button>
                        {/if}
                      </div>

                      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {#each group.visibleTools as tool (tool.id)}
                          <ToolCard {tool} {tokens} />
                        {/each}
                      </div>
                    </section>
                  {/each}
                </div>
              {/if}
            </div>
          </div>
        </div>
      {:else}
        <div bind:this={needsEl} class="scroll-mt-24">
          <div class="mb-8 max-w-2xl">
            <span
              class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted"
            >
              <Icon name="compass" size={13} />
              Guia por necessidade
            </span>
            <h2 class="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              O que você precisa fazer hoje?
            </h2>
            <p class="mt-2 text-sm leading-relaxed text-muted sm:text-base">
              Escolha um objetivo e veja uma seleção de ferramentas recomendadas para ele.
              Você também pode buscar diretamente no catálogo pelo campo acima.
            </p>
          </div>

          <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {#each needCards as card (card.need.id)}
              <button
                type="button"
                onclick={() => selectNeed(card.need.id)}
                aria-pressed={card.active}
                style={`--cat: ${card.meta?.color ?? '#818cf8'}`}
                class={`group relative flex h-full items-start gap-3.5 rounded-2xl border p-4 text-left transition duration-200 ${
                  card.active
                    ? 'border-[color-mix(in_srgb,var(--cat)_55%,transparent)] bg-[color-mix(in_srgb,var(--cat)_9%,var(--surface))] shadow-[0_12px_35px_-22px_var(--cat)]'
                    : 'border-line bg-surface hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--cat)_35%,transparent)]'
                }`}
              >
                <span
                  class="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[color-mix(in_srgb,var(--cat)_25%,transparent)] bg-[color-mix(in_srgb,var(--cat)_12%,transparent)] text-[var(--cat)]"
                >
                  <Icon name={card.need.icon} size={20} />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="flex items-start justify-between gap-2">
                    <span class="block text-sm font-semibold leading-snug text-ink">
                      {card.need.title}
                    </span>
                    {#if card.active}
                      <span
                        class="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--cat)] text-slate-950"
                      >
                        <Icon name="check" size={12} strokeWidth={3} />
                      </span>
                    {/if}
                  </span>
                  <span class="mt-1 block text-xs leading-relaxed text-muted">
                    {card.need.description}
                  </span>
                  <span
                    class="mt-2.5 inline-flex items-center gap-1 text-[0.7rem] font-semibold text-[var(--cat)]"
                  >
                    {card.count} {card.count === 1 ? 'ferramenta' : 'ferramentas'}
                    <Icon name="chevron-right" size={12} />
                  </span>
                </span>
              </button>
            {/each}
          </div>

          {#if selectedNeed && selectedNeedMeta}
            <div bind:this={needResultsEl} class="mt-10 scroll-mt-24">
              <div
                class="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6"
                style={`--cat: ${selectedNeedMeta.color}`}
              >
                <div class="flex items-start gap-3.5">
                  <span
                    class="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-[color-mix(in_srgb,var(--cat)_25%,transparent)] bg-[color-mix(in_srgb,var(--cat)_12%,transparent)] text-[var(--cat)]"
                  >
                    <Icon name={selectedNeed.icon} size={22} />
                  </span>
                  <div>
                    <p
                      class="text-[0.68rem] font-semibold uppercase tracking-wider text-[var(--cat)]"
                    >
                      Recomendadas para você
                    </p>
                    <h3 class="mt-0.5 text-xl font-bold tracking-tight text-ink">
                      {selectedNeed.title}
                    </h3>
                    <p class="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                      {selectedNeed.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onclick={openCategoryFromNeed}
                  class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-[color-mix(in_srgb,var(--cat)_45%,transparent)]"
                >
                  Abrir categoria no catálogo
                  <Icon name="arrow-right" size={14} />
                </button>
              </div>

              <div class="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {#each selectedNeedTools as tool (tool.id)}
                  <ToolCard {tool} />
                {/each}
              </div>
            </div>
          {/if}
        </div>
      {/if}
    </main>
  </div>

  <footer class="border-t border-line bg-surface/40">
    <div
      class="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8"
    >
      <div class="flex items-center gap-3">
        <span
          class="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 text-white"
        >
          <Icon name="code" size={16} strokeWidth={2.5} />
        </span>
        <div>
          <p class="text-sm font-bold tracking-tight text-ink">ForDev</p>
          <p class="text-xs text-muted">Ferramentas e recursos para desenvolvedores.</p>
        </div>
      </div>

      <div
        class="flex flex-col gap-2 text-xs text-muted sm:flex-row sm:items-center sm:gap-4"
      >
        <span>{TOTAL_TOOLS} ferramentas em {TOTAL_CATEGORIES} categorias</span>
        <span class="hidden text-line sm:inline">•</span>
        <button
          type="button"
          onclick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          class="inline-flex items-center gap-1 self-start font-medium text-muted transition hover:text-ink sm:self-auto"
        >
          Voltar ao topo
          <Icon name="arrow-up-right" size={13} className="-rotate-45" />
        </button>
      </div>
    </div>
  </footer>
</div>
