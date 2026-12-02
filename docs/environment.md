# Environment

Measured on the OVH VPS that publishes this game, December 2026.

## 1. Machine

| Item | Value |
| --- | --- |
| OS | Ubuntu (Linux 7.0.0-28-generic) |
| Home | `/home/ubuntu` |
| Python | 3.14.9 — **no PyYAML**; use stdlib or a venv |
| Node | v26.12.1 |
| git | 2.53.0 |
| gh | logged in as `banglarbatman`, scopes `repo, read:org, gist, workflow` |
| Project | `~/.hermes/profiles/ovh/projects/cricket/` |

## 2. The site

- WordPress at `https://banglarbatman.com`, REST API v2, page **ID 568** → `/cricket/`.
- Application-password auth, read from `~/.hermes/.env`: `WP_USERNAME`, `WP_APP_PASSWORD`.

```python
auth = "Basic " + base64.b64encode(f"{user}:{pw}".encode()).decode()
req = urllib.request.Request(
    "https://banglarbatman.com/wp-json/wp/v2/pages/568",
    data=json.dumps({"content": payload}).encode(), method="POST",
    headers={"Authorization": auth, "Accept": "application/json",
             "Content-Type": "application/json",
             "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                           "AppleWebKit/537.36 Chrome/126 Safari/537.36"})
```

The `User-Agent` matters: the route sits behind Cloudflare and a bare Python UA is blocked.

## 3. Three filters that will eat your code

1. **`&` is entity-encoded** in post content. `a && b` is stored as `&#038;&#038;` — entity encoding, not escaping —
   so an inline script dies with `SyntaxError: Invalid or unexpected token`. The payload must contain zero ampersands
   outside the base64 blob.
2. **`wpautop` mangles multi-line scripts**, injecting `<p>`/`<br>`.
3. **A WAF rejects some payloads**: `sleep(` returned `406 Not Acceptable` (SQL-injection signature). Bisect by posting
   line ranges if new code triggers a 406.

`.js` cannot be uploaded as media either — `POST /wp-json/wp/v2/media` returns
`rest_upload_sideload_error — Sorry, you are not allowed to upload this file type.`

## 4. The boot loader that survives all of it

CSS scoped under one wrapper id; JS base64-encoded and decoded at runtime:

```html
<script>(function(){var b=atob("BASE64"),a=new Uint8Array(b.length),i=0;for(;i<b.length;i++){a[i]=b.charCodeAt(i)}
(new Function(new TextDecoder("utf-8").decode(a)))();})();</script>
```

`TextDecoder` is required for UTF-8 — plain `atob` turns every emoji into mojibake. `new Function` keeps the code out
of the parser's way, so entity encoding cannot touch it.

## 5. Verification stack

- Chromium over CDP: `Emulation.setDeviceMetricsOverride(390, 844, deviceScaleFactor=3, mobile=True)`.
- `Page.captureScreenshot` with a `clip` rectangle and `scale: 4` to inspect the 88px pitch band.
- `document.elementFromPoint(x, y)` to prove a tap lands where you think, then `click_at_xy`.
- A vision model over the screenshots with a narrow question ("is anything clipped, overlapping or missing").
- Local iteration: `python3 -m http.server 8899`.

## 6. Claude as a reviewer (no CLI, no Anthropic key)

No `claude` binary and no `ANTHROPIC_API_KEY` here. The opencode gateway does serve Claude:

```bash
set -a; . ~/.hermes/.env; set +a   # OPENCODE_GO_API_KEY
```

```
POST https://opencode.ai/zen/go/v1/chat/completions
Authorization: Bearer $OPENCODE_GO_API_KEY
x-opencode-session: <uuid4>        # required, else 400 MissingSessionID
User-Agent: <browser UA>           # else Cloudflare 403 error 1010
{"model":"claude-haiku-5-5","max_tokens":12000,"messages":[...]}
```

`GET /v1/models` lists exactly one Claude: `claude-haiku-5-5`. Reasoning tokens are billed against `max_tokens`;
at 3000 the response is `content: null`, `finish_reason: "length"`.

## 7. Theme facts

- A sticky sidebar block is `position:sticky; z-index:10` and out-stacks page content — it intercepts taps on anything
  not explicitly stacked above it.
- Content blocks get `margin:0 280px; max-width:720px`, which drags a `position:fixed` overlay off-centre.
- No ancestor has a `transform`, so `position:fixed` behaves; re-check with `getBoundingClientRect()` if the layout
  shifts.
