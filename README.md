# bluebottle_agent

Orders Blue Bottle coffee from DoorDash by driving a real browser via Browserbase + Stagehand. You log in once; the session persists in a Browserbase Context. Subsequent runs reuse that login to add items, set tip, and place the order.

## Why browser automation
DoorDash has no public consumer-ordering API. Uber Eats' consumer API is early-access only. Browser is the only path. Browserbase + Stagehand gives persistent auth (no re-login every run), stealth that gets through DoorDash's bot protection, and LLM-driven `act()`/`extract()` so selector breakage doesn't kill the script.

## One-time setup

```bash
cd /Users/danieltian/Local_Doc/bluebottle_agent
bun install
cp .env.example .env
```

Fill `.env`:
- `BROWSERBASE_API_KEY`, `BROWSERBASE_PROJECT_ID` — from https://www.browserbase.com/settings
- `ANTHROPIC_API_KEY` — your Anthropic key
- leave `BROWSERBASE_CONTEXT_ID` blank for now

Then bootstrap:

```bash
bun run bootstrap
```

This prints a live-view URL. Open it in your browser, go to `doordash.com`, log in, confirm your delivery address is correct, then come back to the terminal and hit Enter. Copy the printed `BROWSERBASE_CONTEXT_ID` into `.env`.

## Configure your order

Edit `src/config.ts`:
- `storeUrl` — DoorDash URL for the specific Blue Bottle location that delivers to you (search doordash.com, pick a store, copy the URL).
- `items` — array of `{ name, modifiers, quantity }`. `modifiers` is free-form text like `"16 oz, oat milk, no sweetener"` — the LLM figures out which option buttons to click.
- `tip` — dollar amount.
- `addressLabel` — the label of a saved address in your DoorDash account (e.g. `"Home"`).

## Place an order

Dry run (stops one click before Place Order, prints checkout summary):

```bash
bun run dry-run
```

Actually submit:

```bash
bun run order
```

## Troubleshooting

- **"Not logged in"** — your Browserbase Context expired or the cookies weren't captured. Re-run `bun run bootstrap`.
- **Clicks the wrong item** — make the item `name` more specific (include size, e.g. `"New Orleans Iced Coffee 16oz"`), or add hints to `modifiers`.
- **Cloudflare challenge on first navigation** — enable Advanced Stealth + residential proxy in your Browserbase project settings.
- **Want to watch it run** — tail the session URL printed in the logs while the script runs.

## Files

- `src/bootstrap.ts` — one-time manual-login flow into a persistent Context.
- `src/order.ts` — the checkout runner.
- `src/config.ts` — order config.
- `src/index.ts` — CLI entry (`--dry-run` / `--submit`).
