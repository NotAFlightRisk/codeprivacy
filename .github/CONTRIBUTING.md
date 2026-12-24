# Contributing

Thanks for helping to keep this accurate 🎉<br />
Most changes are a few lines of YAML. By contributing, you agree to our [Code of Conduct](./CODE_OF_CONDUCT.md).

- [Fix or update an answer](#fix-or-update-an-answer)
- [What's in a tool's file](#whats-in-a-tools-file)
- [Add a tool](#add-a-tool)
- [Log a policy change](#log-a-policy-change)
- [Check your change](#check-your-change)
- [Work on the site](#work-on-the-site)
- [Pull requests](#pull-requests)

---

## Fix or update an answer

Each tool is one file in [`data/tools/`](../data/tools). "Edit the data" at the bottom of a tool's page opens it in GitHub's editor.

1. Read the vendor's page, including the text around the quote
2. Change the answer, the note and the quote
3. Set the source's `read` date to the day you read it, and delete its `archive` link if the quote's changed

Don't fancy YAML? [Send a correction](https://github.com/NotAFlightRisk/codeprivacy/issues/new?template=correction.yml) instead.

---

## What's in a tool's file

```yaml
# yaml-language-server: $schema=https://codeprivacy.peng.ly/schema/tool.json
name: Example Code
vendor: Example Ltd
kind: assistant # or client, for tools that use your own API key
site: https://example.com/
domains: [example.com] # every source has to be on one of these
plans:
  - id: pro
    label: Pro # the vendor's own name for it
    type: individual # individual, team or enterprise
    price: paid # free, paid or quote
    trains:
      value: default-on
      note: Example says it trains on your code unless you opt out.
      sources: [training]
    optout:
      value: you
      note: Example says you can turn it off in your settings.
      sources: [opt-out]
    retention: { value: not-stated }
    zdr: { value: no-offer }
gotchas:
  - text: The opt-out only covers code you send after you turn it off.
    sources: [opt-out]
looked: # every page you read, whether or not it helped
  - https://example.com/privacy
sources:
  training:
    url: https://example.com/privacy
    title: Example Privacy Policy
    quote: we may use your code to train our models
    read: 2026-12-24
```

- `value` is one of the answers in [`data/fields.yml`](../data/fields.yml), which says what each one means. `retention` can also be a length of time, like `30 days`
- `note` is how you read the quote, in 30 words at most. Say what the vendor says, not what it does, as nobody outside can check that
- `quote` is word for word, in one piece, and 30 words at most
- `sources` lists the ids of one or two sources that back the answer up. Only `not-stated` and `no-offer` can go without them
- `optout` is only for plans that train by default, or don't say
- If a tool keeps your code for longer in one place than another, give the longest time and explain the rest in the `note`
- If zero retention only covers the model provider, not the tool itself, add `partial: true` to `zdr`
- If two of the vendor's pages disagree, put its contract or terms ahead of its docs, and add `conflict` with the other answer and its sources
- If a page needs JavaScript, add `by_hand: true` to its source, as the daily check can't read it

Only quote the vendor's own site. Press, reviews and forums don't count.

---

## Add a tool

1. [Open an issue](https://github.com/NotAFlightRisk/codeprivacy/issues/new?template=add_tool.yml) first, so nobody does it twice
2. Copy a file from `data/tools/`. Its file name becomes its address, so `cursor.yml` is [/cursor](https://codeprivacy.peng.ly/cursor)
3. Add a one-colour logo at `static/icons/<id>.svg`

---

## Log a policy change

If a vendor changes what it says about your code, add it to [`data/changes.yml`](../data/changes.yml) with a link to its own announcement. If there wasn't one, link the page that changed, and add a `before` link to an archived copy of how it used to read. Corrections to our own data go in there as well, with who asked for them.

---

## Check your change

The checks on your pull request do this for you, but you can run them yourself:

```bash
npm run validate
npm run check:sources -- --tool cursor
npm run archive -- --tool cursor
```

The first checks the data files, the second looks for each quote on its page, and the last one adds archived copies.

---

## Work on the site

You'll need Node 22.18 or newer. For anything bigger than a small fix, open an issue first.

```bash
git clone git@github.com:NotAFlightRisk/codeprivacy.git
cd codeprivacy
npm install
npm run dev
```

Before you push, run `npm run format`, `npm run check` and `npm test`.

---

## Pull requests

1. Keep it to one thing, like one tool or one fix
2. Title it as a [Conventional Commit](https://www.conventionalcommits.org/), like `fix(data): cursor's retention` or `feat(data): add Example Code`. We squash on merge, so that title ends up in the log
3. If you work for one of these vendors, say so. It's fine, we just need to know
