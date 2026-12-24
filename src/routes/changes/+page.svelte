<script lang="ts">
  import ChangeLog from '#lib/components/ChangeLog.svelte';
  import Seo from '#lib/components/Seo.svelte';

  let { data } = $props();
  const years = $derived([...Map.groupBy(data.changes, ({ date }) => date.slice(0, 4))]);
</script>

<Seo
  title="When AI coding tools changed their code policies"
  description="A dated log of AI coding tools changing their policies on your code, from training to retention, each linked to the vendor's own page."
  path="/changes"
  crumb="Changes"
  modified={data.changes[0]?.date}
/>

<section class="intro">
  <h1>Policy changes</h1>
  <p>
    When a vendor changed its policy on your code, linked to its own page. You can follow along by <a
      href="/rss.xml"
      data-sveltekit-reload
    >
      RSS
    </a>.
  </p>
</section>

{#each years as [year, changes] (year)}
  <section class="section" aria-labelledby="y{year}">
    <h2 id="y{year}">{year}</h2>
    <ChangeLog {changes} names={data.names} />
  </section>
{/each}
