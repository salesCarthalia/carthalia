# Carthalia website

A plain HTML, CSS and JavaScript site in English, French and Arabic. No build step.

## Put it online with GitHub Pages

1. On github.com, create a new public repository, for example `carthalia`.
2. Choose **uploading an existing file** and drag in everything inside this folder (`index.html`, `css`, `js`, `img`, `fonts`, `.nojekyll`). `index.html` must sit at the top level. If you cannot see `.nojekyll`, leave it out; the site works without it.
3. Press **Commit changes**.
4. Open **Settings > Pages**. Under **Branch** pick `main` and `/ (root)`, then **Save**.
5. After a minute or two the site is at `https://YOUR-USERNAME.github.io/carthalia/`.

## Change things

| What | Where |
| --- | --- |
| Prices, currency, email, WhatsApp | `js/config.js` |
| English text | `index.html` |
| French and Arabic text | `js/i18n.js` |
| Colours and layout | `css/style.css` |
| Photos | `img/` (keep the same file names) |

For link previews on WhatsApp and Facebook, open `index.html`, find `og:image`, and write the full address, for example `https://YOUR-USERNAME.github.io/carthalia/img/share.jpg`.

## How orders work

GitHub Pages cannot process payments or send email itself. The order form writes an email to you in the customer's own email app, with buttons to open Gmail or copy the order if nothing opens.

Fonts: Marcellus, Alegreya Sans, Amiri and Tajawal, all under the SIL Open Font License.
