# NakedOrders (web)

Web version of the NakedOrders app. The claude.ai artifact stays the daily tool and is not changed by this.

- `public/` static site (Cloudflare Pages, no build step, output directory `public`)
- `supabase/` database, `login` and `sync` functions (project `nakedorders`)

No passcode, secret or customer data belongs in this repository.
The Apps Script sync file holds a secret and is kept out of git.
