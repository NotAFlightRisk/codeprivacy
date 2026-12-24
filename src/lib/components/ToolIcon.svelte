<script lang="ts">
  let { id }: { id: string } = $props();
</script>

<span class="icon" style:--icon="url('/icons/{id}.svg')"></span>

<style>
  /* one-colour logos, in whatever colour the text is */
  .icon {
    flex: none;
    width: 1.25em;
    height: 1.25em;
    background: currentColor;
    mask: var(--icon) center / contain no-repeat;

    @media (forced-colors: active) {
      background: CanvasText;
      forced-color-adjust: none;
    }
  }
</style>
