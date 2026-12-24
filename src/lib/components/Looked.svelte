<script lang="ts">
  import { shortUrl } from '#lib/format.ts';

  let { urls, id }: { urls: string[]; id?: string } = $props();
</script>

<details {id}>
  <summary>The pages we read</summary>
  <ul>
    {#each urls as url (url)}
      <li><a href={url} target="_blank" rel="noopener external">{shortUrl(url)}</a></li>
    {/each}
  </ul>
</details>

<style>
  details {
    font-size: var(--text-sm);
  }

  summary {
    cursor: pointer;
  }

  ul {
    display: grid;
    gap: var(--space-1);
    padding-top: var(--space-2);
    overflow-wrap: anywhere;
  }
</style>
