<script lang="ts">
  import { replaceState } from '$app/navigation';
  import { onMount, untrack } from 'svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import Grid from '#lib/components/Grid.svelte';
  import Seo from '#lib/components/Seo.svelte';
  import type { Tool } from '#lib/data/types.ts';
  import { applyFilters, fromQuery, noFilters, toQuery } from '#lib/filters.ts';
  import { absolute, providerTrackers, schemaIds, site } from '#lib/site.ts';
  import { planColumns, routeColumns, rowsOf } from '#lib/view.ts';

  let { data } = $props();

  let filters = $state(noFilters());
  const shown = $derived(applyFilters(data.assistants, filters));
  const countPlans = (tools: Tool[]) => tools.reduce((sum, { plans }) => sum + plans.length, 0);

  // the first row starts open, so it's plain there's a quote behind every answer
  let open = $state(untrack(() => ({ [rowsOf(data.assistants[0])[0].id]: 'trains' })));

  let ready = $state(false);
  onMount(() => {
    filters = fromQuery(location.search);
    ready = true;
  });
  $effect(() => {
    const query = toQuery(filters);
    if (ready && query !== location.search) replaceState(query || location.pathname, {});
  });

  const schema = $derived([
    {
      '@type': 'Dataset',
      name: 'What AI coding tools do with your code',
      description: site.description,
      url: absolute('/'),
      license: site.licence,
      isAccessibleForFree: true,
      creator: { '@id': schemaIds.publisher },
      dateModified: data.updated,
      distribution: {
        '@type': 'DataDownload',
        encodingFormat: 'application/json',
        contentUrl: absolute('/api/tools.json')
      }
    }
  ]);
</script>

<Seo
  title="Which AI coding tools train on your code?"
  description={site.description}
  path="/"
  modified={data.updated}
  {schema}
/>

<section class="intro">
  <h1>Does your AI coding tool train on your code?</h1>
  <p>
    What each vendor says about training on your code, how long it's kept and who can opt out. Tap
    an answer to see the quote behind it.
  </p>
</section>

<FilterBar bind:filters shown={countPlans(shown)} total={countPlans(data.assistants)} />

{#if shown.length}
  <Grid
    tools={shown}
    fields={data.fields}
    columns={planColumns}
    label="What each plan does with your code"
    bind:open
  />
{:else}
  <p class="empty">No plans match those filters.</p>
{/if}

<section class="own-key" aria-labelledby="own-key">
  <div class="heading">
    <h2 id="own-key">Tools that use your own key</h2>
    <p>
      Once your code reaches the AI provider, that provider's rules apply. For those, see
      {#each providerTrackers as { name, url }, index (url)}
        {index ? ' and ' : ''}<a href={url} target="_blank" rel="noopener external">
          {name}
        </a>{/each}.
    </p>
  </div>
  <Grid
    tools={data.clients}
    fields={data.fields}
    columns={routeColumns}
    label="Where each client sends your code"
  />
</section>

<style>
  .empty {
    padding-block: var(--space-7);
    border-top: var(--rule-heavy) solid var(--rule);
    color: var(--text-muted);
  }

  .own-key {
    padding-top: var(--space-8);
  }

  .heading {
    display: grid;
    gap: var(--space-2);
    padding-bottom: var(--space-4);

    & p {
      max-width: 65ch;
    }
  }
</style>
