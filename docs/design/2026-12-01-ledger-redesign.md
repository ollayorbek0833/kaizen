# Ledger: a new look and home screen for Kaizen

Status: approved on 1 December 2026.

## Why

Kaizen's interface copies Odoo: Odoo's own plum and teal, its purple top bar, its
launcher of gradient app tiles, its ribbons and "smart buttons". It works, but it
looks like someone else's product, and the first screen after login shows nothing
about the business.

This change gives Kaizen its own identity, called **Ledger**, and replaces the
launcher with a home screen that answers the questions an owner or accountant
opens the app with: how much money is there, who owes us, whom do we owe, how is
the month going, and what needs attention today.

The look comes from the work itself. Kaizen is a bookkeeping tool, so it borrows
from ledger paper: deep green ink, pale green-tinted rows, a double rule under
totals, and red only where something is late or negative.

## Goals

1. Every screen wears the Ledger look, without rewriting every screen.
2. Navigation moves from the top bar and launcher to a sidebar.
3. Home shows live figures from data the app already has.
4. Print / PDF and Excel export keep working exactly as they do now.
5. Everything this change builds or restyles meets WCAG 2.1 AA for contrast,
   keyboard use and labels. Problems that already exist inside pages are fixed
   where a token or a shared component can fix them for every page at once;
   anything that would need page-by-page edits is out of scope.

## Non-goals

- Dark mode.
- Backend changes. Home uses existing endpoints only.
- Translations. Text stays wrapped in `__()` as it is today.
- A chart library. The two charts are small and built by hand.
- Changing fields, workflows or permissions on existing pages.
- Redesigning the inside of every page. Pages get the look through tokens and
  the shared components; only the pages listed under "Pages changed by hand"
  are edited directly.

## What would make this a failure

- An invoice, list or report that prints worse than it does today.
- Meaning carried by colour alone.
- A look that is still recognisably another product's.
- A pull request too large to review. Commits are grouped by area so each can
  be read on its own.

## Constraints found in the code

- Styling lives in few places: `frontend/src/styles.css` (tokens and component
  classes), `frontend/src/ui/*` (shared kit) and `frontend/src/shell/*`.
  Pages also use Tailwind grey classes directly, about 280 times in 63 files.
- Tailwind v4 reads its palette from `@theme`. Redefining `--color-gray-*`
  there re-tints every grey class at once, so those 280 uses need no edits.
- "Inter" is named as the font but never loaded.
- ESLint forbids one module importing another, and modules importing the
  shell. Only the shell may combine modules, so Home lives in the shell.
- Every `GET` endpoint Home needs is open to all three roles (CEO, Manager,
  Accountant), so Home is the same for everyone.
- The frontend has no test runner. CI runs lint, type check and build.
- Print rules in `styles.css` depend on `.no-print`, `.o-sheet`, `.card`,
  `.th`, `.overflow-x-auto`, `.max-w-7xl`, `.max-w-4xl`, `thead` and `tfoot`.
  Those classes must stay on the elements that carry them today (the list
  wrapper, `Page`, `ReportSheet`, `Sheet`).
- Pull request #11 (change own password) edits `shell/App.tsx`,
  `ui/Dialog.tsx`, `frontend/package.json` and `package-lock.json`. This work
  rewrites the shell and adds two packages, so the two will conflict.

## Reference mockups

`docs/design/mockups/home.html` and `docs/design/mockups/invoices.html` are the
two screens direction B was chosen from, and `login.html` shows the sign-in
page in the same look. Open them in a browser. They are static, with invented
sample data.

They decide look and proportions wherever this document is silent: the mark,
sidebar rows, pills, the hero card, the chart, table rhythm. Where they differ
from this document, the document wins. The known differences:

- The mockup lists an app's links flat; the build adds a caption for each
  dropdown group.
- Input borders and the faintest grey are darker in the build, to pass contrast.
- On light backgrounds the mark is inverted (see Shell).

## Approaches considered

Three directions were mocked up on the same two screens (home and the invoice
list) and compared.

| | What it is | Trade-off |
|---|---|---|
| A. Indigo | Today's layout with new colours and type | Least work, but the structure still reads as Odoo and home stays a launcher |
| **B. Ledger** | Sidebar, home dashboard, green ledger look | New shell and home screen to build; stays light, so the existing pages carry over |
| C. Night shift | Dark theme, icon rail, attention board | Pages hard-code light greys, and print must stay light, so it costs the most and risks the most |

**B was chosen.** It gives Kaizen its own identity and a useful first screen,
and because it stays light the existing pages and print styles carry over.

## The design

### Tokens

All in `@theme` in `frontend/src/styles.css`. Names that exist today keep their
names, so existing classes such as `bg-brand` and `text-accent` keep working.

| Token | Value | Used for |
|---|---|---|
| `--font-sans` | `"Onest Variable"`, then the current system stack | All text |
| `--color-brand` | `#0E4D38` | Sidebar, primary buttons, hero card |
| `--color-brand-dark` | `#0A3B2B` | Hover on brand surfaces |
| `--color-brand-light` | `#E6EFE8` | Selected and hover tints, avatars |
| `--color-accent` | `#0E6B4C` | Links, focus borders |
| `--color-accent-dark` | `#0A5239` | Link hover |
| `--color-canvas` | `#F2F5F1` | Page background |
| `--color-gray-50` | `#F6F9F6` | Quiet hover |
| `--color-gray-100` | `#EEF4EF` | Striped rows, soft fills |
| `--color-gray-200` | `#E3E9E4` | Hairlines inside cards |
| `--color-gray-300` | `#D5DED6` | Card borders |
| `--color-gray-400` | `#606F67` | Faint text and icons. 4.7:1 or better on every surface, because pages use `text-gray-400` for readable text on archived and cancelled rows |
| `--color-field` | `#7F9287` | Input borders (3.3:1 on white) |
| `--color-gray-500` | `#55655C` | Secondary text (5.5:1 or better on every surface) |
| `--color-gray-600` | `#4A5A51` | |
| `--color-gray-700` | `#37473E` | Field labels |
| `--color-gray-800` | `#23332B` | |
| `--color-gray-900` | `#15231C` | Body text |
| `--color-red-600` | `#B3261E` | Negative amounts, overdue, errors |
| `--color-red-700` | `#8F1D17` | Red on tinted backgrounds |
| `--color-amber-600` | `#8A5A12` | Warnings |
| `--color-sidebar-muted` | `#C9DDD1` | Inactive sidebar text |
| `--color-chart-revenue` | `#17966A` | Revenue columns |
| `--color-chart-expenses` | `#8A5A12` | Expense columns |
| `--color-aging-0` to `-4` | `#C9D6CD`, `#E6A79F`, `#C24F44`, `#9E2219`, `#6E140F` | Not due, then 1-30, 31-60, 61-90, over 90 days late |

Why red-600 and amber-600 are redefined: Tailwind's own values fall below
4.5:1 on the striped rows (red-600 is 4.33:1) and on white (amber-600 is
3.19:1). Pages use `text-red-600` 38 times, so fixing the token fixes them all.

The revenue and expense colours were checked for colour-blind separation
(worst case 10.8, target 8 or more).

Type: one family, Onest, loaded from the `@fontsource-variable/onest` package
so the app makes no request to a font service. It covers Latin and Cyrillic,
which matters because customer and product names are often typed in Cyrillic.

| Role | Size / weight |
|---|---|
| Body | 14px / 400 |
| Page title | 28px / 700, letter-spacing -0.02em |
| Card title | 16px / 700 |
| Card label | 14px / 500, grey-500 |
| Hero figure | 40px / 700 |
| Figure | 28px / 700 |
| Table header | 12.5px / 600, grey-500 |

Numbers in table columns use `tabular-nums`. Large standalone figures use the
font's normal figures. No all-capitals labels anywhere; the four existing ones
become sentence case.

Shape: controls 8px radius, cards 10px, pills fully rounded, sidebar rows 6px.
Cards are flat with a border; only menus, dialogs and toasts cast a shadow.
Controls are 40px tall.

Focus: a 2px ink outline with a 2px offset on light surfaces, white on the
sidebar. Every interactive element shows it.

Motion: the mobile drawer slides in over 180ms; menus appear without
animation. Nothing else moves. `prefers-reduced-motion` removes the slide.

### Shell

```
┌────────────┬───────────────────────────────────────────────┐
│ K  Kaizen  │  Sales                                        │
│            │  Invoices                     [Export] [New]  │
│ Home       │  53,580,000.00 still to collect, of which ... │
│ Sales    ▾ │  (All 8) (Not paid 3) (Paid 2)  [Search] [Group by] │
│  Orders    │  ┌─────────────────────────────────────────┐  │
│   Invoices │  │ table                                   │  │
│   ...      │  └─────────────────────────────────────────┘  │
│ Purchase   │                                               │
│ ...        │                                               │
│ Settings   │                                               │
│ AK  Aziz   │                                               │
└────────────┴───────────────────────────────────────────────┘
```

- **Sidebar**, 248px, brand green, full height, scrolls on its own, carries
  `no-print`. Top to bottom: the mark and "Kaizen" (links home), "Home", the
  apps the user's role may see in the order of `APPS`, then pushed to the
  bottom: Settings and the user button.
- **Current app** is expanded and shows its menus from `AppDefinition.menus`:
  a direct link becomes a row; a dropdown group becomes a small caption with
  its links under it. Other apps are collapsed. Clicking an app opens its
  landing page, which expands it. There is no separate expand control.
- **Active row**: white text, semibold, a lighter background and
  `aria-current="page"`. Inactive rows use the muted sidebar colour.
- **User button** at the bottom shows avatar, name and role. It opens a menu
  upward with `@username`, and "Log out". The menu is where "Change password"
  from pull request #11 goes.
- **Below 1024px** the sidebar becomes a drawer. A 52px brand-green bar shows
  a menu button, the current app's name and the avatar. The drawer is 280px,
  opens over a dimmed page, holds focus while open, and closes on Escape, on
  a tap outside and on navigation.
- The mark is a rounded square with a "K" over a short double rule. On the
  sidebar it is white with green lettering. On light backgrounds (the login
  page) it is inverted: brand green with white lettering.
- `AppDefinition.color` (the gradient) is removed. `icon` stays and is used
  in the sidebar.

### Shared components

The props of every component stay as they are unless a row says otherwise, so
pages need no changes.

| Component | Change |
|---|---|
| `.btn`, `.btn-secondary`, `.btn-danger`, `.btn-link` | New colours, 8px radius, 40px tall, semibold. Disabled: 50% opacity, as now |
| `.input` | 8px radius, `field` border so the edge passes 3:1, accent focus ring, grey-500 placeholder |
| `.o-input` | A quiet boxed field instead of an underline. Disabled (how forms show a posted record today): no border, ink text. Inside line tables in a sheet: border shows on hover and focus only |
| `.card` | 10px radius, grey-300 border, no shadow |
| `ControlPanel` | Becomes a page header on the canvas, not a white strip. See "Page header" below. Row 2: filter pills, then search, "Group by", view switch and the record count. New optional prop `summary` renders one line under the title |
| Filter pills | Every filter of the list is a toggle pill with a count; "All" comes first and clears the filters. Groups keep today's rule (same group: either; different groups: both) and are set apart by a wider gap. Pills wrap. The old filter panel and the chips inside the search box go away |
| `useSearch` | Also returns `total` and a count per filter (rows that pass that filter, out of all rows). Reads `?filter=a,b` from the address at load. When the parameter is present it **replaces** the list's `defaultFilters`; keys the list does not have are ignored |
| "Group by" | A button with a menu of the list's groupings. When one is active the button reads "Group by: Customer" and has a clear control |
| `ListView` | Sits in a card with page gutters. Inside a `.card` or a dialog (9 of its 29 uses today) it draws no frame or gutters of its own, without those pages being edited. Even rows are striped grey-100. Totals row gets a double top rule in ink. Grouped lists drop the stripes and use hairlines so group rows stand out. Rows that open a record can be focused and opened with Enter |
| `Badge` | Same six tones, new colours: grey is white with a border; green `#DDEFE4`/`#0B5A3F`; yellow `#F3E7CC`/`#6B4A0B`; red `#F9DEDB`/`#8F1D17`; blue `#DCE8F0`/`#1F4E6B`; purple becomes brand-light with brand text |
| `Ribbon` | A flat tag at the sheet's top right in the tone's colours. No rotation |
| `Sheet` | 10px radius, border, no shadow. Keeps the `o-sheet` class for print |
| `StatusBar` | Sits on the canvas above the sheet. Stages are a joined pill row: current is brand green, done has a check, later ones are grey |
| `SheetTitle`, `FieldGroup`, `Field` | New type sizes. Group titles in sentence case. Field labels medium weight |
| `Notebook` | Underline tabs: the active tab has ink text and a brand underline |
| `SmartButton(s)` | A quiet right-aligned row at the top of the sheet. Figure in ink, caption in grey |
| `Totals` | Double rule above the strong row |
| `Dialog` | 12px radius, bold title. Also gains focus handling it lacks today: focus moves into the dialog when it opens, Tab stays inside it, and focus returns to the opener on close. The same helper serves the mobile drawer. #11 changes one line of this file, so the merge stays small |
| `Toast` | Moves to the top right corner (no top bar to clear). White card with an icon; the coloured left edge goes |
| `KanbanGrid` | Flat cards, 10px radius; hover shows a brand border |
| `Avatar` | One calm style in place of eight colours: brand-light with brand initials. New prop `tone="inverse"` for the sidebar |
| `EmptyState`, `Page`, `StatCard` | New type and gutters. Stat labels in sentence case |
| `ReportSheet`, `StatementTable` | Section rows in sentence case on grey-100; account codes in the normal font |

Page gutters: 36px from 1024px up, 16px below.

### Page header

`ControlPanel` decides its own form from props pages already pass, so no page
is edited for it.

| Page kind | How it is recognised | Header |
|---|---|---|
| List, dashboard, plain report | One crumb, `printTitle` not `false` | Small grey line with the current app's name; the crumb as the 28px page title; Export and actions on the right |
| Record (the six form pages) | More than one crumb | No large title, because the sheet below already shows the record's name. One 14px line: app name, parent crumbs as links, the last crumb in ink. Actions on the right |
| Report with its own sheet heading (cash flow, balance sheet, profit and loss) | `printTitle={false}` | Same compact line as a record, so the title is not shown twice |

The app's name reaches `ControlPanel` through a small React context that lives
in `ui/` and is filled by the shell, so `ui/` does not import the shell.

### Home

A new page in `frontend/src/shell/home/`, shown at `/` to every role.

```
Home                                              [+ New invoice]
Tuesday, 1 December 2026

┌ Cash and bank ───────┐ ┌ Customers owe us ───┐ ┌ We owe vendors ─────┐
│ 160,940,000.00       │ │ 53,580,000.00       │ │ 31,750,000.00       │
│                      │ │ 27,450,000.00 of it │ │ To 2 vendors        │
│ Cash      18,640,000 │ │ is overdue          │ │                     │
│ Bank     142,300,000 │ │ [49% | 33% | 18% ]  │ │ Toshkent Plast  ... │
└──────────────────────┘ │ legend with amounts │ │ Andijon Karton  ... │
                         └─────────────────────┘ └─────────────────────┘
┌ Revenue and expenses ───────────────┐ ┌ Needs attention ────────────┐
│ Revenue / Expenses / Profit, month  │ │ 3 invoices are overdue      │
│ columns for the last 6 months       │ │ 3 products are below min... │
│                                     │ │ 2 purchase orders are wai...│
└─────────────────────────────────────┘ │ The books are balanced      │
                                        └─────────────────────────────┘
```

| Card | Data | Shows |
|---|---|---|
| Cash and bank | `accounting summary` for this month | Cash plus bank as the one large figure on a brand-green card; cash and bank on two lines below |
| Customers owe us | `sales receivables-aging` | Sum of `total`; how much of it is overdue; a 28px segmented bar of the five age groups with each share printed inside; a legend with amounts for the groups that are not zero; advances and overpayments as one grey line when there are any. Links to the aging report |
| We owe vendors | `supplier-balances` | Sum of positive balances; number of vendors; the three largest. Links to Vendors |
| Revenue and expenses | `accounting summary`, once per month | Revenue, expenses and profit for this month so far; paired columns for this month and the five before it. Links to profit and loss |
| Needs attention | invoices, products, purchase orders, trial balance, period lock | One row per problem, then the state of the books |

Chart rules: columns at most 20px wide with a 2px gap inside a pair, rounded
tops, square at the baseline; thin grey gridlines; axis ticks rounded to clean
numbers in compact form (40M, 80M); a legend; values printed on the latest
month only; hovering or focusing a month shows its three figures. Text is
always in text colours, never in a series colour. Negative profit is shown in
red with a minus sign.

"Needs attention" rows, each a link:

| Row appears when | Text | Opens |
|---|---|---|
| Any invoice is overdue | "3 invoices are overdue" / "27,450,000.00 past due. The oldest is 34 days late." | Invoices with `?filter=overdue` |
| Any active product is low on stock | "3 products are below minimum stock" / first three names | Products with `?filter=low,active` |
| Any purchase order is confirmed but not received | "2 purchase orders are waiting for receipt" / first three numbers | Purchase orders with `?filter=confirmed` |
| Debits and credits differ | "The books do not balance" / "Debits and credits differ by 1,200.00." | Trial balance |
| Always, last, when they match | "The books are balanced" / "Periods are locked up to 31 Oct 2026." or "No period is locked yet." | Accounting dashboard |

Each link names every filter that defines its count, so the list it opens
shows exactly the records Home counted. Counts of one use the singular:
"1 invoice is overdue". When no problem row applies, the card says "Nothing
needs attention." above the books row.

States, per card, so one failed request does not blank the page:

| State | What the card shows |
|---|---|
| Loading | Title at once; grey blocks where figures will be |
| Failed | "This did not load. Check your connection and try again." with a "Try again" button |
| No receivables | "No one owes anything right now." and no bar |
| No payables | "Nothing is owed to vendors." |
| No activity in six months | "No revenue or expenses were posted in the last 6 months." |

The date uses a new `longDate()` helper in `lib/format.ts` ("Tuesday,
1 December 2026").

The sums behind Home (age-group totals, overdue count and oldest, low stock,
orders awaiting receipt, month ranges, axis scale) are plain functions in one
file, separate from the components, so they can be tested without a browser.

### Pages changed by hand

| Page | Change |
|---|---|
| `shell/App.tsx` | New shell; the launcher is removed; `/` renders Home |
| `shell/apps.tsx` | `color` removed |
| Login | Two panels, as in `mockups/login.html`. Left: brand green with faint ruled lines and a double margin line like account paper, the mark, "Kaizen", one line saying what the app covers, and "Powered by Team Kaizen". Right: the form on the canvas. Below 860px the green panel becomes a band on top. The show/hide password button stays |
| Invoices | Summary line under the title ("53,580,000.00 still to collect, of which 27,450,000.00 is overdue."). The "Overdue" badge becomes "34 days late" and the due date turns red. Excel export text is unchanged |
| Invoice form | Its "Overdue" badge uses the same "34 days late" wording |
| Accounting dashboard | Its month/year switch adopts the new pill style |
| Pages with a hard-coded brand, gradient or `rounded` that now looks wrong | Fixed where found during the visual pass |

### Accessibility

Contrast, measured:

| Pair | Ratio |
|---|---|
| Body text on canvas | 14.8:1 |
| Secondary text on white / canvas / striped row | 6.2 / 5.6 / 5.5:1 |
| Faint text (grey-400) on white / canvas / striped row | 5.3 / 4.8 / 4.7:1 |
| Links on white / striped row | 6.5 / 5.8:1 |
| Red on white / striped row | 6.5 / 5.9:1 |
| White on sidebar | 9.8:1 |
| Muted sidebar text | 6.9:1 |
| Badge green / yellow / red / blue | 6.9 / 6.6 / 7.0 / 7.1:1 |
| Input border on white | 3.3:1 |
| Labels inside the age bar | 4.7:1 or better |

The two lightest segments of the age bar are below 3:1 against the card, so
the bar never stands alone: each segment prints its share and the legend gives
names and amounts.

- Landmarks: the sidebar is a labelled `nav`; the page content is `main`.
- Keyboard: everything reachable by Tab in visual order; menus, dialogs and
  the drawer close on Escape and return focus to their button; dialogs and
  the drawer keep Tab inside while open; list rows open on Enter.
- Status is never colour alone: every badge has text, every attention row has
  an icon and a sentence.
- Charts have a text alternative: an accessible name that states the latest
  figures, and a link to the report that holds the full table.
- Layout holds at 200% zoom and at 390px wide. Wide tables scroll inside their
  card.

### Print

The sidebar and mobile bar carry `no-print`, and `main` takes the full width.
Striped rows print, since the stylesheet already forces exact colours. The
existing print rules are kept and re-checked against an invoice, a list and a
report.

## Testing and checking

- Add Vitest (a version that supports the installed Vite) with an
  `npm test` script, and a "Test" step in the CI frontend job.
- Unit tests for the Home functions and for `useSearch` counts and
  `?filter=`, written before the code they cover.
- `npm run lint` and `npm run build` stay green.
- By eye, on a local instance with a throwaway account: Home, a list, a
  grouped list, a kanban view, a form sheet, a report, a dialog and login, at
  1440px, 1024px and 390px; keyboard only; print preview of an invoice, a
  list and a report.

## Delivery

- Branch `feature/ledger-redesign`, one pull request, commits grouped as:
  tokens and font; shell; shared components; Home; page changes; docs and
  release.
- README: the sentence that says the UI follows Odoo is rewritten.
- CHANGELOG and version: a minor release (new features, nothing removed from
  the data). The number is the next free minor when the pull request is
  ready. Today #11 claims 1.4.0 and #12 claims 1.5.0, which would make this
  1.6.0.
- Pull request #11 is not a gate. This branch is built on today's `main`, and
  the new user menu is written so an entry can be added in one place. If #11
  merges first, this branch merges `main` and adds "Change password" to the
  menu. If this merges first, #11 rebases onto the new shell.

## Risks

| Risk | Handling |
|---|---|
| Re-tinting greys lowers contrast somewhere unexpected | The visual pass covers every page type; the ratios in this document are recomputed for the final tokens |
| Pages with their own `rounded` or shadow look slightly off beside the new components | Fixed where seen; not hunted exhaustively |
| Home makes about a dozen requests | They run in parallel and each card loads on its own. A single summary endpoint is a possible later change |
| The CI file changes | One added step; reviewed by its owner |

## Left to the builder

Exact spacing where this document gives none; the look of loading blocks; how
Home is split into components; the tooltip mechanism for the chart; which
lucide icons the attention rows use; whether Settings is pinned by its key or
by a new field on `AppDefinition`.

## Changes made while building

Decisions taken during the build that differ from, or add to, the text above.

- **"Not paid" is no longer red.** Sales and purchase show it as a neutral badge, as in the mockup. Red stays for late and negative.
- **More pages were edited than listed.** Six report pages and three record pages padded themselves, so they were moved onto the shared gutters to line up with the new header. The Products low-stock banner and two ledger dialogs got the same treatment.
- **Sheets, reports and dashboards are left-aligned**, not centred, so they line up with the page header.
- **List cells do not wrap below 1024px.** The table scrolls sideways instead. On paper cells wrap again, so a list still fits the sheet.
- **Stripes come from one rule in the stylesheet**, so a row with its own background (failed logins in the audit log) keeps it.
- **The mobile bar shows the menu button and the app name only.** The user menu is in the drawer.
- **The sidebar draws its own avatar**, so `Avatar` did not get a `tone` prop.
- **A group caption that repeats the app's name is hidden** in the sidebar (Accounting > "Accounting").
- **Account and product codes use the text typeface.** `font-mono` now points at Onest.
- **Totals** draw a single rule above a subtotal and the double rule only above the last figure.
- **The mark lives in `ui/`**, because the sign-in page is a module and may not import the shell.
- **The focus helper takes no argument.** It works for as long as the dialog or drawer is mounted.

- **Pull request #11 (change own password) is merged into this branch.** Its "Change password" entry sits in the new user menu, and the dialog is opened from the shell so it stays open when the mobile drawer closes. Whichever of the two pull requests reaches `main` first, the other no longer conflicts. This replaces the note under Delivery.

Known gap: an "Other income" record highlights "Expenses" in the sidebar, because both kinds of entry share one address.
