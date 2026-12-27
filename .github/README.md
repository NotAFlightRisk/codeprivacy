<h1 align="center">CodePrivacy</h1>
<p align="center">
<img src="https://raw.githubusercontent.com/NotAFlightRisk/codeprivacy/refs/heads/main/static/favicon.svg" width="32" />
<br />
<i>What AI coding tools say they do with your code, plan by plan</i>
<br />
<b>🌐 <a href="https://codeprivacy.peng.ly/">codeprivacy.peng.ly</a></b><br />
</p>

<p align="center">
<a href="https://codeprivacy.peng.ly/"><img src="screenshot.png" width="800" alt="The table of plans, with Kiro's free plan opened to show the AWS quotes that say it can train on your code" /></a>
</p>

<details>
  <summary>Contents</summary>

- [About](#about)
- [Contributing](#contributing)
- [The data](#the-data)
- [Keeping it fresh](#keeping-it-fresh)
- [Deployment](#deployment)
- [Development](#development)
- [Credits](#credits)

</details>

## About

Whether an AI coding tool trains on your code often depends on which plan you're on. CodePrivacy keeps track of what each vendor says about it: whether it trains on your code, who can opt out, how long your code's kept and whether you can get zero data retention.

Each answer comes with the vendor's own words, a link to the page, the date we read it and usually an archived copy. There are no scores or rankings.

---

## Contributing

Spotted something wrong or out of date? [Send a correction](https://github.com/NotAFlightRisk/codeprivacy/issues/new?template=correction.yml), or edit the tool's file in [`data/tools/`](../data/tools) and open a pull request. The [contributing guide](./CONTRIBUTING.md) explains what goes in it. You can [suggest a tool](https://github.com/NotAFlightRisk/codeprivacy/issues/new?template=add_tool.yml) too.

---

## The data

Each tool is one YAML file in [`data/tools/`](../data/tools). The questions and what each answer means are in [`data/fields.yml`](../data/fields.yml), and policy changes are in [`data/changes.yml`](../data/changes.yml).

You can also get the data from the site:

| URL                                                                 | What's in it                                                 |
| ------------------------------------------------------------------- | ------------------------------------------------------------ |
| [`/api/tools.json`](https://codeprivacy.peng.ly/api/tools.json)     | Every tool, plan, answer and source, plus the policy changes |
| [`/schema/tool.json`](https://codeprivacy.peng.ly/schema/tool.json) | The JSON Schema for a tool's file                            |
| [`/rss.xml`](https://codeprivacy.peng.ly/rss.xml)                   | A feed of policy changes                                     |
| [`/llms.txt`](https://codeprivacy.peng.ly/llms.txt)                 | A plain text version for AI assistants                       |

It's [CC BY 4.0](../data/LICENSE), so use it for anything as long as you credit CodePrivacy. That doesn't cover the vendors' quotes, which still belong to them.

---

## Keeping it fresh

A [daily check](./workflows/source-check.yml) looks for every quote on the page it came from. If a quote's gone, or the text around it has changed, the site marks the rows that rely on it and opens an issue here. They stay marked until someone reads the page again. It never changes an answer or a read date by itself.

---

## Deployment

It's a static site, so you can host it anywhere that serves files. For example:

- **Cloudflare**: Fork the repo, add your `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets, change the domain and owner in [`deploy.yml`](./workflows/deploy.yml), then run the workflow
- **Vercel (or any static host)**: Fork the repo and deploy it there, or use the button below
- **Docker**: Run `docker run -p 8080:8080 notaflightrisk/codeprivacy` (from [DockerHub](https://hub.docker.com/r/notaflightrisk/codeprivacy), or use `ghcr.io/notaflightrisk/codeprivacy` for [GHCR](https://github.com/NotAFlightRisk/codeprivacy/pkgs/container/codeprivacy))
- **From a release**: Download `site.zip` from the [latest release](https://github.com/NotAFlightRisk/codeprivacy/releases/latest), then `unzip site.zip -d site && npx serve site`
- **From source**: Follow the [development](#development) steps, then run `npm run build`. The site ends up in `build/`

[![1-Click Deploy to Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FNotAFlightRisk%2Fcodeprivacy&demo-title=CodePrivacy&demo-url=https%3A%2F%2Fcodeprivacy.peng.ly)

---

## Development

You'll need [Node](https://nodejs.org/) 22.18 or newer, and [Git](https://git-scm.com/). It's a [SvelteKit](https://svelte.dev/docs/kit) site, built from the YAML.

```bash
git clone git@github.com:NotAFlightRisk/codeprivacy.git
cd codeprivacy
npm install
npm run dev
```

Then open [localhost:5173](http://localhost:5173).

| Command                                  | What it does                                      |
| ---------------------------------------- | ------------------------------------------------- |
| `npm run validate`                       | Checks the data files                             |
| `npm run check:sources -- --tool cursor` | Looks for each of a tool's quotes on its page     |
| `npm run archive -- --tool cursor`       | Finds or saves an archived copy of each new quote |
| `npm test`, `npm run check`              | Runs the tests, checks the types                  |
| `npm run build`, then `npm run preview`  | Builds the site and serves it                     |

---

## Credits

Tool logos belong to their owners. Most come from [Lobe Icons](https://github.com/lobehub/lobe-icons) (MIT).

##### Contributors

[![contributors badge](https://readme-contribs.as93.net/contributors/NotAFlightRisk/codeprivacy?shape=squircle)](https://github.com/NotAFlightRisk/codeprivacy/graphs/contributors)

---

<!-- License + Copyright -->
<p  align="center">
  <a href="https://github.com/NotAFlightRisk"><img width="64" src="https://pixelflare.cc/iain/gif/penguin-dance.gif" /></a><br>
  <sup>
    <i>Code licensed under <a href="../LICENSE">MIT</a>, data under <a href="../data/LICENSE">CC BY 4.0</a>, © <a href="https://peng.ly">NotAFlightRisk</a> 2026</i>
  </sup>
</p>

<!--
oooh, hello there! hope you're having a nice day :)
   |\__      |\___
 (:> __)X  (:o ___(
   |/        |/
-->
