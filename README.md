# Chuvar

The website for Chuvar (ചുവർ), 26 Malayalam and English fonts for posters and one font of festival ornaments, designed by Rahul.

![The Chuvar website](proofs/website-desktop.png)

The page opens on a painted wall in 3D that is repainted for each festival as you scroll. Visitors write a caption on the wall in Manglish (`onashamsakal` becomes ഓണാശംസകൾ), see it painted in every font, look at every letter, and order by email. The Manglish typing runs in the browser: `website/src/manglish.ts`, with its words in `website/src/words.ts`.

Built with Vite, TypeScript, Three.js, GSAP and Lenis.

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
| `website/src/wall/` | The painted 3D wall |
| `website/public/licence.html` | The font licence |

The finished fonts, the artwork and the scripts that make them are for sale, so they are not in this public repository.

## Working on it

`main` always works. Make each change on its own branch (`feature/...` for something new, `fix/...` for a repair), run `npm run build`, open a pull request, then merge it.

## Putting it online

On Vercel, set `website` as the root directory. The rest is in `website/vercel.json`.

## Rights

© 2026 Rahul. All rights reserved. The fonts in `website/public/fonts/` are previews for this site and may not be used anywhere else.
Libraries and fonts by other people are listed in `website/public/third-party.txt`.
