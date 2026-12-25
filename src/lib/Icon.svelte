<script lang="ts">
  import { icons, type IconName } from './icons'

  let {
    name,
    size = 20,
    strokeWidth = 2,
    className = '',
  }: {
    name: IconName
    size?: number
    strokeWidth?: number
    className?: string
  } = $props()
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  class={className}
  aria-hidden="true"
>
  {@html icons[name]}
</svg>
