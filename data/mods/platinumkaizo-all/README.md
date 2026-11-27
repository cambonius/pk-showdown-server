# Platinum Kaizo mod

Showdown mod for the Platinum Kaizo formats. It is generated from the Kaizo calc's dex data
(`PK-Showdown-Server/src/js/data/dex`) by `generate.js`.

## Files

| File | What it is |
|---|---|
| `generate.js` | Turns the calc's dex data into this mod. Rerun it after the calc data changes. |
| `generated/` | Output of `generate.js`. Rewritten on every run: don't edit it. |
| `pokedex.ts`, `moves.ts`, `abilities.ts`, `items.ts`, `learnsets.ts` | Your hand-written changes, merged over `generated/`. Never overwritten. |
| `tiers.ts` | Kaizo tiers (AG > Uber > OU > UU > RU > NU), AG-only abilities, and the OU nature/IV restrictions. Edit this to move Pokémon between tiers. |
| `scripts.ts` | Applies `tiers.ts` over the inherited Gen 4 tiers; unlisted Pokémon become OU, NFE or LC. |
| `REVIEW.md` | What the generator couldn't translate and needs code by hand. |

## Where the pieces live

- **Server** (`pokemon-showdown`): this mod, plus the formats in `config/custom-formats.ts`. The standard
  Showdown formats were removed from `config/formats.ts`; `git checkout config/formats.ts` restores them.
- **Client** (`pokemon-showdown-client`, next to this server): the teambuilder and battle screen. It has its
  own copy of the Kaizo data (`gen4kaizo`), built from this mod. The server serves it at its own address
  (e.g. http://localhost:8000) through `customhttpresponse` in `config/config.js`.

The official client at play.pokemonshowdown.com can't show Kaizo data, so players must use this server's address.

## After changing Kaizo data or this mod

From the `pokemon-showdown` folder:

```sh
node data/mods/platinumkaizo-all/generate.js   # only if the calc data changed
node build                                     # compile the server
```

Then rebuild the client so the teambuilder matches. From the `pokemon-showdown-client` folder:

```sh
node build full --no-update
```

Finally restart the server. Players may need to refresh with Ctrl+F5.

The client builds its data from `pokemon-showdown-client/caches/pokemon-showdown`, a local clone of this
server with this mod folder linked in, so it always uses the same mod files.

## Logins

Accounts work like normal Showdown (Register, log in with a password, stay logged in, Change password),
but they belong to this server: Smogon's login server doesn't accept the self-hosted client, so
`config/kaizo-login.js` does its job. Accounts are separate from play.pokemonshowdown.com accounts.

- Data lives in `config/kaizo-login/` (not in git): `accounts.json` holds usernames and password hashes,
  and `private-key.pem` signs logins. **Keep that folder private and back it up.**
- Names in `config/usergroups.csv` (staff) can only be registered from the server computer itself.
  Register your own name before adding it there or opening the server to others.
- To reset someone's password, delete their entry from `accounts.json`; they can then register again.
- `noguestsecurity` in `config/config.js` turns logins off again (any name, no password) for local testing.
