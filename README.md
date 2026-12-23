# Chuvar

The website for Chuvar (ചുവർ), 26 Malayalam and English fonts for posters and one font of festival ornaments, designed by Rahul.

![The Chuvar website](proofs/website-desktop.png)

The page opens on a pookkalam, a carpet of flower petals. Visitors write their own caption in the middle, and see it there and in three rings, each in another font; a click on a ring brings its font to the middle. At the end of the page the wind takes the flowers and leaves the name. Captions are typed in Manglish (`onashamsakal` becomes ഓണാശംസകൾ), and the page goes on to every font, every letter and the order by email. The Manglish typing runs in the browser: `website/src/manglish.ts`, with its words in `website/src/words.ts`.

Built with Vite, TypeScript, WebGL, GSAP and Lenis.

## Run it

On Windows, double-click `Start website.cmd`. Or, inside `website/` (needs Node.js):

    npm ci
    npm run dev

`npm run dev -- --host` also shows it on a phone in the same Wi-Fi. `npm run build` makes the finished site in `website/dist/`.

## Where things are

| File | What it holds |
| --- | --- |
| `website/index.html` | Page text and posters |
| `website/src/style.css` | Colours and layout |
| `website/src/prices.ts` | Prices and the email address for orders |
| `website/src/fonts.ts` | Font names, sample words and colours (made by a script) |
| `website/src/flowers/` | The pookkalam at the start and the end: its patterns, and the petals that lie, fall and blow away |
| `website/public/licence.html` | The font licence |
| `installers/` | The Windows installers, in one zip |

The artwork and the scripts that make the fonts are not in this repository.

## Installers

`installers/Chuvar-installers.zip` holds 28 installers for Windows: one for each font, and `Install Chuvar (all fonts).exe` for the whole set. In that one you choose Malayalam, English or both, and which fonts to install. Every installer can also uninstall.

Unzip the file and open an installer. They are not signed, so Windows may show a warning the first time.

## Working on it

`main` always works. Make each change on its own branch (`feature/...` for something new, `fix/...` for a repair), run `npm run build`, open a pull request, then merge it.

## Putting it online

1. On [vercel.com/new](https://vercel.com/new), import this repository.
2. Leave every setting as it is, with the root directory at the top of the repository, and press Deploy. The settings are in `vercel.json`.

After that, every push to `main` updates the site, and every other branch gets its own preview address. The sharing picture, `robots.txt` and `sitemap.xml` use the address Vercel gives the site. After adding your own domain, deploy once more so that they use it.

## Rights

© 2026 Rahul. All rights reserved. The fonts in `website/public/fonts/` are previews for this site and may not be used anywhere else. The fonts in the installers are covered by the font licence.
Libraries and fonts by other people are listed in `website/public/third-party.txt`.
