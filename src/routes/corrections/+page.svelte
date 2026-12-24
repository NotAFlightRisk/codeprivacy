<script lang="ts">
  import Seo from '#lib/components/Seo.svelte';
  import { correctionUrl, site } from '#lib/site.ts';
</script>

<Seo
  title="Correct an answer"
  description="Found a wrong answer or an old quote on CodePrivacy? Open an issue or send an email, and you'll hear back within a week."
  path="/corrections"
  crumb="Corrections"
/>

<section class="intro">
  <h1>Something wrong?</h1>
  <p>
    <a href={correctionUrl()} target="_blank" rel="noopener external">Open an issue</a> or email
    <a href="mailto:{site.email}?subject=CodePrivacy%20correction">{site.email}</a>. We'll answer
    within a week.
  </p>
</section>

<section class="section" aria-labelledby="send">
  <h2 id="send">What to send</h2>
  <div class="prose">
    <p>
      The tool, the plan, and a link to the vendor's page with the sentence that shows we've got it
      wrong.
    </p>
  </div>
</section>

<section class="section" aria-labelledby="next">
  <h2 id="next">What happens next</h2>
  <div class="prose">
    <p>
      We read the page again. If you're right, we fix the answer, the quote and the date. If we
      don't agree, we'll tell you why.
    </p>
  </div>
</section>

<section class="section" aria-labelledby="vendors">
  <h2 id="vendors">If it's your product</h2>
  <div class="prose">
    <p>
      The same goes for vendors. We need a public page that we can quote, so if the answer isn't
      written down anywhere yet, publish it and send us the link. Corrections that a vendor asked
      for are listed on the <a href="/changes">changes page</a>, along with who asked.
    </p>
  </div>
</section>
