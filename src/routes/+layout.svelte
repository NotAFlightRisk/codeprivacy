<script lang="ts">
  import { page } from '$app/state';
  import { site } from '#lib/site.ts';
  import '../app.css';

  let { children } = $props();

  const nav = [
    { href: '/changes', label: 'Changes' },
    { href: '/methodology', label: 'Methodology' },
    { href: '/contributing', label: 'Contribute' }
  ];
</script>

<svelte:head>
  <link rel="alternate" type="application/rss+xml" title="Policy changes" href="/rss.xml" />
</svelte:head>

<a class="skip" href="#main">Skip to content</a>

<header>
  <a class="wordmark" href="/">
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path class="half" d="M0 0h16v32H0z" />
      <path class="other half" d="M16 0h16v32H16z" />
      <path class="quotes" d="M12.5 9 6 16l6.5 7M19.500 9 26 16l-6.500 7" />
    </svg>
    {site.name}
  </a>
  <nav aria-label="Main">
    {#each nav as { href, label } (href)}
      <a {href} aria-current={page.url.pathname === href ? 'page' : undefined}>{label}</a>
    {/each}
  </nav>
</header>

<main id="main">
  {@render children()}
</main>

<footer>
  <p>Nobody pays to be listed here. This isn't legal advice, so check your own contract.</p>
  <ul>
    <li><a href="/corrections">Corrections</a></li>
    <li><a href="/rss.xml" data-sveltekit-reload>RSS</a></li>
    <li><a href="/api/tools.json" data-sveltekit-reload>JSON</a></li>
    <li><a href={site.repo} target="_blank" rel="noopener external">GitHub</a></li>
  </ul>
</footer>

<style>
  .skip {
    position: absolute;
    left: var(--pad);
    top: -10rem;
    z-index: 1;
    padding: var(--space-2) var(--space-3);
    background: var(--text);
    color: var(--surface);

    &:focus {
      top: var(--space-2);
    }
  }

  header,
  main,
  footer {
    max-width: var(--page);
    margin-inline: auto;
    padding-inline: var(--pad);
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2) var(--space-5);
    padding-block: var(--space-4);
  }

  .wordmark {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-md);
    font-weight: 700;
    letter-spacing: -0.03em;
    text-decoration: none;

    & svg {
      width: 1.75rem;
      height: 1.75rem;
    }

    & .half {
      fill: var(--trains);
    }

    & .other {
      fill: var(--clear);
    }

    & .quotes {
      fill: none;
      stroke: var(--on-strong);
      stroke-width: 3.5;
    }
  }

  nav {
    display: flex;
    gap: var(--space-5);
    font-size: var(--text-sm);
    font-weight: 500;

    & a {
      padding-block: var(--space-1);
      text-decoration: none;

      &:hover,
      &[aria-current='page'] {
        text-decoration: underline;
      }
    }
  }

  main {
    padding-block: var(--space-5) var(--space-8);
  }

  footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-3) var(--space-6);
    padding-block: var(--space-4) var(--space-6);
    font-size: var(--text-sm);
    color: var(--text-muted);

    & ul {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2) var(--space-5);
    }
  }
</style>
