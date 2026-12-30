# lacrimosica.com

A small, static personal website for Mômô Goudarzi.

## Local preview

Run a local static server (the script is an ES module, so opening `index.html` from disk does not work):

```sh
python3 -m http.server 8003
```

Then visit `http://localhost:8003`.

## Deploy

The site runs on Cloudflare Workers as static assets (no Worker script) and is served at `lacrimosica.com` and `www.lacrimosica.com`. From the repo root:

```sh
wrangler login   # once
wrangler deploy
```

- `wrangler.jsonc` sets the Worker name and the two custom domains.
- `.assetsignore` is an allowlist: only `index.html`, `styles.css`, `main.js`, `favicon.svg`, `assets/`, `js/` and `it/` are uploaded. If you add a new top-level file or folder that the site needs, add a `!/name` line there or it won't be deployed.

The site is plain HTML, CSS and ES modules; no build step or dependencies are required.

## Tests

The logic in `js/` has tests in `tests/`, run with Node's built-in test runner (Node 22.7 or later, nothing to install):

```sh
node --test
```

GitHub Actions runs the same command on every pull request and on every push to `main` (`.github/workflows/test.yml`).

`tests/languages.test.js` keeps the English and Italian versions in step:

- A module under `it/` must be identical to the English one or only re-export it. The exceptions are the modules that hold translated text, listed in `TRANSLATED` at the top of that file. Their logic is not compared, so make changes to it in both copies.
- `index.html` and `it/index.html` must load the same modules and have the same section ids in the same order.
