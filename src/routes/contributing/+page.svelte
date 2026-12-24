<script lang="ts">
  import Seo from '#lib/components/Seo.svelte';
  import { site } from '#lib/site.ts';
</script>

<Seo
  title="How to contribute"
  description="Every tool on CodePrivacy is one YAML file on GitHub. How to fix an answer, add a tool, check your change and reuse the data."
  path="/contributing"
  crumb="Contribute"
/>

<section class="intro">
  <h1>How to contribute</h1>
  <p>
    Every tool is one YAML file
    <a href="{site.repo}/tree/main/data/tools" target="_blank" rel="noopener external">
      on GitHub
    </a>, and anyone can suggest a change to it.
  </p>
</section>

<section class="section" aria-labelledby="fix">
  <h2 id="fix">Fix an answer</h2>
  <div class="prose">
    <p>
      Open the tool's file, change the answer and the quote behind it, and set <code>read</code> to the
      day you read the vendor's page. Then open a pull request.
    </p>
  </div>
</section>

<section class="section" aria-labelledby="add">
  <h2 id="add">Add a tool</h2>
  <div class="prose">
    <p>
      It has to be a coding tool that people can use today, with its plans and policies on public
      pages. Copy the file of a similar tool and work through it. Your editor will suggest keys and
      values from <a href="/schema/tool.json" data-sveltekit-reload>the schema</a>.
    </p>
  </div>
</section>

<section class="section" aria-labelledby="check">
  <h2 id="check">Check your change</h2>
  <div class="prose">
    <p>
      The first command checks the file, and the second one checks that every quote is on its page.
    </p>
    <pre><code
        >npm run validate
npm run check:sources -- --tool cursor</code
      ></pre>
  </div>
</section>

<section class="section" aria-labelledby="reuse">
  <h2 id="reuse">Reuse the data</h2>
  <div class="prose">
    <p>
      It's all in <a href="/api/tools.json" data-sveltekit-reload>one JSON file</a>, free to reuse
      under <a href={site.licence} target="_blank" rel="noopener external">CC BY 4.0</a> with a link back.
      The vendors' quotes are theirs, so the licence doesn't cover those.
    </p>
  </div>
</section>

<style>
  pre {
    margin: 0;
    padding: var(--space-4);
    overflow-x: auto;
    background: var(--surface-sunken);
  }
</style>
