<script lang="ts">
  import { highlightSegments } from './search'

  let { text, tokens = [] }: { text: string; tokens?: string[] } = $props()

  const segments = $derived(highlightSegments(text, tokens))
</script>

{#each segments as segment}{#if segment.match}<mark class="search-mark">{segment.text}</mark>{:else}{segment.text}{/if}{/each}
