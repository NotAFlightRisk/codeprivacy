<script lang="ts">
  import { planTypes } from '#lib/data/types.ts';
  import { isFiltered, noFilters, type Filters } from '#lib/filters.ts';
  import { planTypeNames } from '#lib/view.ts';

  let {
    filters = $bindable(),
    shown,
    total
  }: { filters: Filters; shown: number; total: number } = $props();

  const flip = <Value,>(current: Value, value: Value) => (current === value ? undefined : value);
</script>

{#snippet toggle(label: string, on: boolean, press: () => void)}
  <button type="button" aria-pressed={on} onclick={press}>{label}</button>
{/snippet}

<div class="bar" role="group" aria-label="Filter the plans">
  <div>
    {@render toggle('No plan trains by default', filters.training === 'off', () => {
      filters.training = flip(filters.training, 'off');
    })}
    {@render toggle('Trains on a plan you can buy', filters.training === 'default', () => {
      filters.training = flip(filters.training, 'default');
    })}
    {@render toggle('Zero retention available', filters.zero, () => {
      filters.zero = !filters.zero;
    })}
  </div>
  <div>
    {#each planTypes as type (type)}
      {@render toggle(planTypeNames[type], filters.type === type, () => {
        filters.type = flip(filters.type, type);
      })}
    {/each}
  </div>
  <p>
    <span role="status">
      {isFiltered(filters) ? `${shown} of ${total} plans` : `${total} plans`}
    </span>
    {#if isFiltered(filters)}
      <button type="button" class="clear" onclick={() => (filters = noFilters())}>Clear</button>
    {/if}
  </p>
</div>

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-4);
    padding-block: var(--space-3);
    font-size: var(--text-sm);

    & div {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    & p {
      display: flex;
      gap: var(--space-3);
      margin-left: auto;
      color: var(--text-muted);
    }
  }

  button {
    padding: var(--space-1) var(--space-3);
    border: var(--rule-thin) solid var(--rule);
    background: var(--surface);
    transition: background-color var(--quick) var(--ease);

    &:hover {
      background: var(--surface-hover);
    }

    &[aria-pressed='true'] {
      background: var(--text);
      color: var(--surface);
    }

    &.clear {
      padding: 0;
      border: 0;
      background: none;
      color: var(--text);
      text-decoration: underline;
    }
  }
</style>
