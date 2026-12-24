<script lang="ts">
  import type { SourceView } from '#lib/data/types.ts';
  import { formatDate } from '#lib/format.ts';

  let { source }: { source: SourceView } = $props();
</script>

<figure>
  <blockquote cite={source.url}>{source.quote}</blockquote>
  <figcaption>
    <a href={source.url} target="_blank" rel="noopener external">{source.title}</a>
    {#if source.archive}
      <a href={source.archive} target="_blank" rel="noopener external">Archived copy</a>
    {/if}
    <span>Read <time datetime={source.read}>{formatDate(source.read)}</time></span>
    {#if source.by_hand}
      <span>Checked by hand</span>
    {:else if source.found}
      <span>Checked <time datetime={source.found}>{formatDate(source.found)}</time></span>
    {/if}
    {#if source.changed}
      <strong>
        Changed on <time datetime={source.changed}>{formatDate(source.changed)}</time>, not re-read
        yet
      </strong>
    {:else if source.unwatched}
      <strong>
        Not watched since <time datetime={source.unwatched}>{formatDate(source.unwatched)}</time>
      </strong>
    {/if}
  </figcaption>
</figure>

<style>
  figure {
    display: grid;
    gap: var(--space-2);
    margin: 0;
  }

  figcaption {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-4);
    font-size: var(--text-xs);
    color: var(--text-muted);

    & strong {
      padding-inline: var(--space-1);
      background: var(--changed-surface);
      color: var(--changed);
      font-weight: 600;
    }
  }
</style>
