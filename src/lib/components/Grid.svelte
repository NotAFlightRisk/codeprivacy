<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import { slide } from 'svelte/transition';
  import Clause from '#lib/components/Clause.svelte';
  import ToolIcon from '#lib/components/ToolIcon.svelte';
  import type { Field, Tool } from '#lib/data/types.ts';
  import { formatDate } from '#lib/format.ts';
  import { answerFor, byId, planNote, rowsOf, type Column } from '#lib/view.ts';

  let {
    tools,
    fields,
    columns,
    label,
    open = $bindable({})
  }: {
    tools: Tool[];
    fields: Field[];
    columns: Column[];
    label: string;
    /** the column that's open on each row, by the row's id */
    open?: Record<string, string | undefined>;
  } = $props();

  const named = $derived(byId(fields));
  const planned = $derived(tools.some(({ plans }) => plans.length));
  const span = $derived(columns.length + (planned ? 3 : 2));

  const toggle = (row: string, column: string) =>
    (open[row] = open[row] === column ? undefined : column);
</script>

<table class={planned ? 'plans' : 'routes'} aria-label={label}>
  <thead>
    <tr>
      <th class="tool" scope="col">Tool</th>
      {#if planned}<th class="plan" scope="col">Plan</th>{/if}
      {#each columns as { id, label, extra } (id)}
        <th class={id} scope="col">
          {label}
          {#if extra}<small>{extra}</small>{/if}
        </th>
      {/each}
      <th class="read" scope="col">Last read</th>
      <th class="found" scope="col">Last checked</th>
    </tr>
  </thead>
  {#each tools as tool (tool.id)}
    {const rows = $derived(rowsOf(tool))}
    <tbody>
      {#each rows as { id, plan, cells, fresh }, index (id)}
        {const shown = $derived(columns.find((column) => column.id === open[id]))}
        <tr>
          {#if !index}
            <!-- twice the rows leaves room for one open quote under each -->
            <th class="tool" scope={planned ? 'rowgroup' : 'row'} rowspan={rows.length * 2}>
              <a href="/{tool.id}"><ToolIcon id={tool.id} />{tool.name}</a>
              {#if tool.formerly}<small>Was {tool.formerly}</small>{/if}
            </th>
          {/if}
          {#if plan}
            <th class="plan" scope="row">
              {plan.label}
              {#if planNote(plan)}<small>{planNote(plan)}</small>{/if}
            </th>
          {/if}
          {#each columns as column (column.id)}
            {const answer = $derived(answerFor(column, cells, named))}
            <td
              class="answer"
              data-tone={answer?.tone}
              data-label={answer && column.short}
              style:grid-area={column.id}
            >
              {#if answer}
                <button
                  type="button"
                  aria-expanded={shown === column}
                  aria-controls={shown === column ? `${id}/quote` : undefined}
                  onclick={() => toggle(id, column.id)}
                >
                  <span>{answer.label}</span>{#if answer.extra}<span class="visually-hidden">
                      ,
                    </span>
                    <small>{answer.extra}</small>{/if}
                </button>
              {:else}
                <span class="blank">Not needed</span>
              {/if}
            </td>
          {/each}
          <td class="read" data-label="Read">
            <time datetime={fresh.read}>{formatDate(fresh.read)}</time>
          </td>
          <td class="found">
            {#if fresh.changed}
              <strong>
                Source changed on <time datetime={fresh.changed}>{formatDate(fresh.changed)}</time>,
                not re-read yet
              </strong>
            {:else if fresh.unwatched}
              <strong>
                Not watched since <time datetime={fresh.unwatched}>
                  {formatDate(fresh.unwatched)}
                </time>
              </strong>
            {:else if fresh.found}
              <span data-label="Checked">
                <time datetime={fresh.found}>{formatDate(fresh.found)}</time>
              </span>
            {:else}
              {fresh.by_hand ? 'By hand' : 'Not checked yet'}
            {/if}
          </td>
        </tr>
        {#if shown}
          <tr class="detail" id="{id}/quote">
            <td colspan={span}>
              <div transition:slide={{ duration: prefersReducedMotion.current ? 0 : 220 }}>
                {#each shown.fields as field (field)}
                  {const cell = $derived(cells[field])}
                  {#if cell}
                    <Clause field={named[field]} {cell} {tool} named={shown.fields.length > 1} />
                  {/if}
                {/each}
              </div>
            </td>
          </tr>
        {/if}
      {/each}
    </tbody>
  {/each}
</table>

<style>
  table {
    width: 100%;
    border-spacing: 0;
    table-layout: fixed;
    font-size: var(--text-sm);
    line-height: 1.35;
  }

  th,
  td {
    padding: var(--space-3);
    text-align: left;
    vertical-align: top;
  }

  thead th {
    position: sticky;
    top: 0;
    z-index: 1;
    padding-block: var(--space-2);
    border-bottom: var(--rule-heavy) solid var(--rule);
    background: var(--surface);
    font-size: var(--text-xs);
    font-weight: 600;
    vertical-align: bottom;
  }

  small {
    display: block;
    text-wrap: balance;
    font-size: var(--text-xs);
    font-weight: 400;
    color: var(--text-muted);
  }

  /* these widths put the plan and the last answer on the page's own columns */
  .tool {
    width: 24.5%;
    padding-left: 0;

    /* lined up with the name, past the icon */
    & small {
      padding-left: 1.75rem;
    }

    & a {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: var(--text-base);
      font-weight: 650;
      letter-spacing: -0.01em;
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }
  }

  .plan {
    width: 14.5%;
    font-weight: 550;
  }

  .kept {
    width: 13%;
  }

  .read,
  .found {
    width: 10%;
    font-size: var(--text-xs);
  }

  td:is(.read, .found) {
    color: var(--text-muted);
  }

  .found strong {
    display: inline-block;
    padding: var(--space-1);
    background: var(--changed-surface);
    color: var(--changed);
    font-weight: 600;
  }

  /* a rule under each plan, and a full one under each tool */
  tbody {
    & > tr > * {
      border-bottom: var(--rule-thin) solid var(--rule-faint);
    }

    & > tr:last-child > *,
    & .tool {
      border-bottom-color: var(--rule);
    }
  }

  .blank {
    display: block;
    padding: var(--space-3);
    color: var(--text-muted);
  }

  .answer {
    position: relative;
    padding: 0;
    background: var(--tone, transparent);
    color: var(--on-tone, inherit);

    & button {
      width: 100%;
      padding: var(--space-3);
      border: 0;
      background: none;
      text-align: left;

      /* the whole cell's the button, however tall the row gets */
      &::before {
        content: '';
        position: absolute;
        inset: 0;
      }

      &:hover::before,
      &[aria-expanded='true']::before {
        box-shadow: inset 0 0 0 2px var(--text);
      }

      &:focus-visible {
        outline: 0;

        &::before {
          outline: 2px solid var(--text);
          outline-offset: 2px;
        }
      }
    }

    & button span {
      text-decoration: underline dotted;
      text-decoration-color: color-mix(in srgb, currentColor 55%, transparent);
      text-underline-offset: 0.3em;
    }

    & small {
      color: inherit;
    }

    &[data-tone='trains'],
    &[data-tone='clear'],
    &[data-tone='choice'] {
      font-weight: 600;
    }
  }

  .detail > td {
    padding: 0;
    background: var(--surface-sunken);

    & div {
      display: grid;
      gap: var(--space-5);
    }

    & > div {
      padding: var(--space-4) 0 var(--space-5) var(--space-3);
    }
  }

  /* on a phone each row folds into three columns, and each cell says what it is */
  @media (max-width: 60rem) {
    table,
    thead,
    tbody,
    th,
    td,
    :is(.tool, .plan, .read, .found) {
      display: block;
      width: auto;
    }

    tr {
      display: grid;
      grid-template-columns: minmax(0, 11fr) minmax(0, 10fr) minmax(0, 13fr);
    }

    .plans tr {
      grid-template-areas:
        'tool tool tool'
        'plan trains kept'
        'read optout kept'
        'found optout kept';
    }

    .routes tr {
      grid-template-areas:
        'tool tool tool'
        'path keeps telemetry'
        'read found .';
    }

    thead {
      position: absolute;
      clip-path: inset(50%);
    }

    [data-label]::before {
      content: attr(data-label) ' ';
      font-size: var(--text-xs);
      color: var(--text-muted);
    }

    .answer[data-label]::before {
      display: block;
      padding: var(--space-2) var(--space-2) 0;
      font-weight: 400;
      color: inherit;
    }

    /* nothing to read down, so a gap says enough */
    .blank {
      position: absolute;
      clip-path: inset(50%);
    }

    .answer[data-label] button {
      padding-top: 0;
    }

    table {
      border-top: var(--rule-heavy) solid var(--rule);
    }

    tbody {
      border-bottom: var(--rule-thin) solid var(--rule);

      & > tr > *,
      & .tool,
      & > tr:last-child > * {
        border: 0;
      }

      & > tr:not(:last-child) {
        border-bottom: var(--rule-thin) solid var(--rule-faint);
      }
    }

    .tool {
      grid-area: tool;
      padding: var(--space-4) 0 var(--space-1);
    }

    .plan {
      grid-area: plan;
      padding: var(--space-2) var(--space-2) 0 0;
    }

    .read {
      grid-area: read;
      padding: 0 var(--space-2) 0 0;
    }

    .found {
      grid-area: found;
      padding: 0 var(--space-2) var(--space-2) 0;
    }

    .answer button {
      padding: var(--space-2);
    }

    tr.detail {
      display: block;
    }
  }
</style>
