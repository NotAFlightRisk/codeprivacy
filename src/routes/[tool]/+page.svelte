<script lang="ts">
  import ChangeLog from '#lib/components/ChangeLog.svelte';
  import Clause from '#lib/components/Clause.svelte';
  import Looked from '#lib/components/Looked.svelte';
  import Quote from '#lib/components/Quote.svelte';
  import Seo from '#lib/components/Seo.svelte';
  import ToolIcon from '#lib/components/ToolIcon.svelte';
  import { formatList, shortUrl } from '#lib/format.ts';
  import { absolute, correctionUrl, editUrl } from '#lib/site.ts';
  import { answersTo } from '#lib/view.ts';

  let { data } = $props();
  const { tool, fields, changes } = $derived(data);

  const questions = $derived(
    fields.flatMap((field) => {
      const answers = answersTo(tool, field);
      return answers.length ? [{ field, answers }] : [];
    })
  );
  const known = $derived(tool.formerly ? `${tool.name} (was ${tool.formerly})` : tool.name);
  const title = $derived(
    tool.route ? `Where ${known} sends your code` : `Does ${known} train on your code?`
  );
  const description = $derived(
    tool.route
      ? `Where ${tool.name} sends your code when you use your own API key, what it keeps and what usage data it sends, with a quote for every answer.`
      : `What ${tool.vendor} says about training on your code in ${tool.name}, who can opt out, how long it's kept and whether you can get zero retention, plan by plan.`
  );
</script>

<Seo
  {title}
  {description}
  path="/{tool.id}"
  crumb={tool.name}
  modified={data.modified}
  about={{
    '@type': 'SoftwareApplication',
    '@id': absolute(`/${tool.id}#tool`),
    name: tool.name,
    url: tool.site,
    applicationCategory: 'DeveloperApplication',
    author: { '@type': 'Organization', name: tool.vendor }
  }}
/>

<section class="intro">
  <h1><ToolIcon id={tool.id} /> {tool.name}</h1>
  <p>
    {#if tool.formerly}It used to be {tool.formerly}.{/if}
    {#if tool.vendor !== tool.name}By {tool.vendor}.{/if}
    <a href={tool.site} target="_blank" rel="noopener external">{shortUrl(tool.site)}</a>
  </p>
</section>

{#each questions as { field, answers } (field.id)}
  <section class="section" aria-labelledby={field.id}>
    <h2 id={field.id}>{field.question}</h2>
    <ul class="answers">
      {#each answers as { cell, option, plans, readings } (cell)}
        <li>
          <p class="answer">
            <strong data-tone={option.tone}>{option.label}</strong>
            {#if plans.length}<span>{formatList(plans)}</span>{/if}
          </p>
          <Clause {field} {cell} {tool} {readings} listed />
        </li>
      {/each}
    </ul>
  </section>
{/each}

{#if tool.gotchas?.length}
  <section class="section" aria-labelledby="gotchas">
    <h2 id="gotchas">Worth knowing</h2>
    <ul class="answers">
      {#each tool.gotchas as { text, sources } (text)}
        <li>
          <div class="gotcha">
            <p>{text}</p>
            {#each sources as id (id)}<Quote source={tool.sources[id]} />{/each}
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}

{#if changes.length}
  <section class="section" aria-labelledby="changes">
    <h2 id="changes">Policy changes</h2>
    <ChangeLog {changes} />
  </section>
{/if}

<section class="section" aria-labelledby="yours">
  <h2 id="yours">Your own contract</h2>
  <div class="prose">
    <p>If you've signed a contract with {tool.vendor}, it wins over this page, so check it.</p>
    <p>
      Something wrong here?
      <a href={correctionUrl(tool.name)} target="_blank" rel="noopener external">
        Send a correction
      </a>
      or <a href={editUrl(tool.id)} target="_blank" rel="noopener external">edit the data</a>.
    </p>
    {#if tool.looked?.length}<Looked id="looked" urls={tool.looked} />{/if}
  </div>
</section>

<style>
  h1 :global(.icon) {
    display: inline-block;
    width: 0.8em;
    height: 0.8em;
    vertical-align: -0.05em;
  }

  .answers {
    display: grid;
    gap: var(--space-6);

    & > li {
      display: grid;
      gap: var(--space-3);

      & + li {
        padding-top: var(--space-5);
        border-top: var(--rule-thin) solid var(--rule-faint);
      }
    }
  }

  .answer {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-2) var(--space-3);

    & strong {
      padding: var(--space-1) var(--space-3);
      border: var(--rule-thin) solid var(--tone, var(--rule));
      background: var(--tone, transparent);
      color: var(--on-tone, inherit);
      font-weight: 650;
    }
  }

  .gotcha {
    display: grid;
    gap: var(--space-3);
    max-width: 32rem;

    & p {
      font-weight: 600;
    }
  }
</style>
