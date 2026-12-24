<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import { track } from '#lib/plausible.ts';
  import { site } from '#lib/site.ts';

  let { status, tools = [] }: { status: number; tools?: { id: string; name: string }[] } = $props();

  afterNavigate(() => status === 404 && track('404', { path: location.pathname }));

  const missing = $derived(status === 404);
  const heading = $derived(missing ? 'Page not found' : 'Something broke');
  const bug = $derived(encodeURIComponent(`[Bug]: ${status} on ${page.url.pathname}`));
</script>

<svelte:head>
  <title>{heading} - {site.name}</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<section class="intro">
  <h1>{heading}</h1>
  <p>
    {#if missing}
      There's nothing at this address. Try <a href="/">the table</a>{tools.length
        ? ', or one of these'
        : ''}.
    {:else}
      Refresh the page, and if it keeps happening,
      <a
        href="{site.repo}/issues/new?template=bug_report.yml&title={bug}"
        target="_blank"
        rel="noopener external"
      >
        tell us
      </a>.
    {/if}
  </p>
</section>

{#if tools.length}
  <ul>
    {#each tools as { id, name } (id)}<li><a href="/{id}">{name}</a></li>{/each}
  </ul>
{/if}

<style>
  ul {
    columns: 14rem;
    padding-top: var(--space-4);
    border-top: var(--rule-heavy) solid var(--rule);
  }

  li {
    padding-block: var(--space-1);
  }
</style>
