<script lang="ts">
  import Looked from '#lib/components/Looked.svelte';
  import Quote from '#lib/components/Quote.svelte';
  import type { Cell, Field, Tool } from '#lib/data/types.ts';
  import { formatList } from '#lib/format.ts';
  import { optionOf, type Reading } from '#lib/view.ts';

  let {
    field,
    cell,
    tool,
    listed = false,
    readings = [{ note: cell.note, plans: [] }],
    named = false
  }: {
    field: Field;
    cell: Cell;
    tool: Tool;
    /** the pages we read are listed further down the page */
    listed?: boolean;
    /** for plans that share the quote but not what it means for them */
    readings?: Reading[];
    /** say what it's answering, when there's more than one side by side */
    named?: boolean;
  } = $props();

  const option = $derived(optionOf(field, cell.value));
  const other = $derived(cell.conflict && optionOf(field, cell.conflict.value));
</script>

<div class="clause">
  {#if named}<h3>{field.label}: {option.label}</h3>{/if}
  {#if cell.sources}
    <div class="theirs">
      <p class="who">{tool.vendor} says</p>
      {#each cell.sources as id (id)}<Quote source={tool.sources[id]} />{/each}
      {#if cell.conflict && other}
        <p class="who">Another of its pages says otherwise: {other.label}</p>
        {#each cell.conflict.sources ?? [] as id (id)}<Quote source={tool.sources[id]} />{/each}
      {/if}
    </div>
  {/if}
  <div class="ours">
    <p class="who">Our reading</p>
    {#each readings as { note, plans } (note)}
      <p>
        {#if readings.length > 1}<strong>{formatList(plans)}:</strong>{/if}
        {note ?? option.meaning}
      </p>
    {/each}
    {#if !cell.sources && listed}
      <p><a href="#looked">The pages we read</a></p>
    {:else if !cell.sources}
      <Looked urls={tool.looked ?? []} />
    {/if}
  </div>
</div>

<style>
  /* nine of the page's twelve columns: five for their words, four for ours */
  .clause {
    display: grid;
    grid-template-columns: repeat(9, minmax(0, 1fr));
    gap: var(--space-3) var(--space-5);

    & > * {
      grid-column: 1 / -1;
      padding-right: var(--space-3);
    }

    @media (min-width: 48rem) {
      & > .theirs {
        grid-column: span 5;
      }

      & > .theirs + .ours {
        grid-column: span 4;
      }
    }
  }

  h3 {
    font-size: var(--text-base);
    letter-spacing: 0;
  }

  .theirs,
  .ours {
    display: grid;
    align-content: start;
    gap: var(--space-2);
  }

  .ours {
    max-width: 60ch;
  }

  .theirs {
    gap: var(--space-4);
  }

  .who {
    font-size: var(--text-xs);
    color: var(--text-muted);

    &:first-child {
      margin-bottom: calc(-1 * var(--space-2));
    }
  }

  strong {
    font-weight: 600;
  }
</style>
