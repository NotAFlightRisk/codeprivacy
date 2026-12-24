<script lang="ts">
  import type { Change } from '#lib/data/types.ts';
  import { formatDate } from '#lib/format.ts';

  let {
    changes,
    names
  }: {
    changes: Change[];
    /** tool names by id, to say which tool each change is about */
    names?: Record<string, string>;
  } = $props();
</script>

<ol>
  {#each changes as change (change)}
    <li>
      <div class="when">
        <time datetime={change.date}>{formatDate(change.date)}</time>
        {#if names}<a href="/{change.tool}">{names[change.tool]}</a>{/if}
      </div>
      <div class="what">
        <h3>{change.title}</h3>
        <p>{change.summary}</p>
        {#if change.quote}<blockquote cite={change.url}>{change.quote}</blockquote>{/if}
        <p class="source">
          <a href={change.url} target="_blank" rel="noopener external">{change.source}</a>
          {#if change.before}
            <a href={change.before} target="_blank" rel="noopener external">How it read before</a>
          {/if}
          {#if change.kind === 'correction'}
            <span>Correction{change.asked_by ? `, asked for by ${change.asked_by}` : ''}</span>
          {/if}
        </p>
      </div>
    </li>
  {/each}
</ol>

<style>
  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2) var(--space-5);
    padding-block: var(--space-4);
    border-bottom: var(--rule-thin) solid var(--rule-faint);

    &:first-child {
      padding-top: 0;
    }
  }

  .when {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    align-self: start;
    gap: 0 var(--space-3);
    padding-top: 0.15em;
    font-size: var(--text-sm);
  }

  .what {
    display: grid;
    gap: var(--space-1);
    max-width: 65ch;
  }

  /* on the page's own columns, two for the date and the rest for the story */
  @media (min-width: 48rem) {
    li {
      grid-template-columns: repeat(9, minmax(0, 1fr));
    }

    .when {
      flex-direction: column;
      grid-column: span 2;
    }

    .what {
      grid-column: span 7;
    }
  }

  h3 {
    font-size: var(--text-md);
  }

  blockquote {
    padding-top: var(--space-3);
  }

  .source {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-4);
    font-size: var(--text-xs);
    color: var(--text-muted);
  }
</style>
