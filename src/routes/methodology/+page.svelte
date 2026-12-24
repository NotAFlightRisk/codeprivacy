<script lang="ts">
  import Seo from '#lib/components/Seo.svelte';
  import { providerTrackers } from '#lib/site.ts';

  let { data } = $props();
</script>

<Seo
  title="How we read AI coding tool policies"
  description="How CodePrivacy picks its sources, what each answer means, and how it checks every day that the vendors' pages still say what we quoted."
  path="/methodology"
  crumb="Methodology"
/>

<section class="intro">
  <h1>How we read the policies</h1>
  <p>Where the answers come from, what each one means, and how we keep them up to date.</p>
</section>

<section class="section" aria-labelledby="sources">
  <h2 id="sources">Sources</h2>
  <div class="prose">
    <p>
      We read each vendor's privacy, security, terms and pricing pages, and quote the sentence that
      answers the question, word for word and 30 words at most. The reading beside it is ours, not
      theirs. We only quote the vendor's own sites.
    </p>
    <p>
      We can only tell you what a vendor says. Nobody outside the company can check what it really
      does with your code.
    </p>
  </div>
</section>

<section class="section" aria-labelledby="answers">
  <h2 id="answers">What the answers mean</h2>
  <div class="fields">
    {#each data.fields as { id, question, options, partial } (id)}
      <div {id}>
        <h3>{question}</h3>
        <dl>
          {#each Object.values( { ...options, ...(partial && { partial }) } ) as { label, meaning, tone } (label)}
            <div>
              <dt data-tone={tone}><span>{label}</span></dt>
              <dd>{meaning}</dd>
            </div>
          {/each}
        </dl>
      </div>
    {/each}
  </div>
</section>

<section class="section" aria-labelledby="disagree">
  <h2 id="disagree">When there's more than one answer</h2>
  <div class="prose">
    <p>
      Sometimes a vendor's pages don't agree. We quote both, and put its contract or terms ahead of
      its docs.
    </p>
    <p>
      A tool can keep your code for longer in one place than another, like a chat in the cloud and
      one in your editor. We give the longest time, and explain the rest beside it.
    </p>
  </div>
</section>

<section class="section" aria-labelledby="dates">
  <h2 id="dates">The two dates</h2>
  <div class="prose">
    <p>
      "Last read" is the day we last read the vendor's page and checked that the answer still holds.
      "Last checked" is the last day a script found our quote still on the page. It looks every day,
      but a few pages need JavaScript, so we check those by hand.
    </p>
    <p>
      If a quote goes missing, or the text around it changes, the row turns amber until we've read
      the page again. If a page won't load for three days running, the row says so. A page that
      blocks our script hasn't changed, so we don't count it as a change.
    </p>
  </div>
</section>

<section class="section" aria-labelledby="missing">
  <h2 id="missing">What's not here</h2>
  <div class="prose">
    <p>
      There are no scores or rankings, and nothing here is legal advice. We leave out AI model
      providers, since {#each providerTrackers as { name, url }, index (url)}
        {index ? ' and ' : ''}<a href={url} target="_blank" rel="noopener external">
          {name}
        </a>{/each}
      already track those. Contracts can also differ in Europe and the UK, and we don't have separate
      rows for that yet.
    </p>
  </div>
</section>

<style>
  .fields {
    display: grid;
    gap: var(--space-6);
  }

  h3 {
    padding-bottom: var(--space-3);
    font-size: var(--text-md);
  }

  dl > div {
    display: grid;
    grid-template-columns: 13rem minmax(0, 1fr);
    gap: var(--space-1) var(--space-5);
    align-items: baseline;
    padding-block: var(--space-2);
    border-top: var(--rule-thin) solid var(--rule-faint);

    @media (max-width: 40rem) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  dt {
    font-weight: 600;
  }

  dt[data-tone] span {
    padding: var(--space-1) var(--space-2);
    background: var(--tone);
    color: var(--on-tone, inherit);
  }

  dd {
    max-width: 60ch;
  }
</style>
