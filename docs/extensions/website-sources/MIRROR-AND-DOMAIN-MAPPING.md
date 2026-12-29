# Mirror and Domain Mapping (`hutatsu-extensions`)

**Audit Date:** 2026-12-29  
**Repository:** `Cukurikik/hutatsu-extensions` (`main` @ `78eb543` + `index.json` canonical logo fix)

## Counting Rule
- **Independent providers:** `14` entries in `index.json` (11 scraping/media + 3 open-API: `archive`, `radio-browser`, `jikan`).
- **Mirror entries:** `25` URLs listed inside `mirrors[]` across 5 providers. Mirrors are **never** counted as independent providers.

## Provider → Domain Mapping

| Provider ID | Version | Canonical `baseUrl` | `mirrors[]` Count | Mirrors / Redirects / Notes |
|---|---|---|---:|---|
| `animestream` | `1.3.5` | `https://anichin.co` | 11 | `anichin.co`, `animexin.dev`, `animekhor.org`, `samehadaku.li`, `anoboy.be`, `donghuaria.com`, `lmanime.com`, `misterdonghua.com`, `nontondonghua.com`, `otakudesu.me.uk`, `anichin.my` (Cloudflare 403, placed last) |
| `muvipro` | `1.0.7` | `https://filmlayarkaca21.xyz` | 10 | `filmlayarkaca21.xyz` (static iframe, excluded from `idmuvi`), `lk21layarkaca21film.live` ← `lk21layarkacafilm.net`, `klikxxi.media` ← `klikxxi.stream`, `klikxxi.app`, `indoxxidlix.global` ← `indoxxidlix.tech`, `idlix.casa`, `animeplay.org` |
| `toroflix` | `1.0.5` | `https://anichin.co.uk` | 2 | `anichin.co.uk`, `v1.anichin.space` |
| `tailwind` | `1.0.6` | `https://anichin.help` | 1 | `anichin.help` |
| `rebahinlk21` | `1.0.2` | `https://rebahinlk21.lol` | 1 | `rebahinlk21.lol` |
| `drakor` | `1.0.7` | `https://drakorid.to` | 0 | Single canonical domain |
| `kebioskop` | `1.0.4` | `https://bioskopkeren.top` | 0 | Single canonical domain |
| `donghuazone` | `1.0.8` | `https://www.donghuazone.com` | 0 | Single canonical domain |
| `kotakanime` | `1.0.3` | `https://otakudesu.monster` | 0 | Independent from `otakudesu.me.uk` |
| `animeindo` | `1.0.8` | `https://anime-indo.lol` | 0 | Alternative to blocked `animeindo.cloud` |
| `animechina` | `1.0.3` | `https://www.animechina.ws` | 0 | Single canonical domain |
| `archive` | `1.0.0` | `https://archive.org` | 0 | Open API |
| `radio-browser` | `1.0.0` | `https://www.radio-browser.info` | 0 | Open API |
| `jikan` | `1.0.0` | `https://api.jikan.moe/v4` | 0 | Open API (metadata only) |
