# Almanac

A searchable collection of notable people and their stories.

**Live site:** https://digital-builds-in.github.io/Almanac/

![Almanac home screen](screenshot.png)

| Dark theme | Collection |
| --- | --- |
| ![Home screen in the dark theme](screenshots/dark.png) | ![Search and field filters](screenshots/collection.png) |

| About and sources | Phone |
| --- | --- |
| ![About section](screenshots/about.png) | <img src="screenshots/phone.png" alt="Home screen on a phone" width="260"> |

The screenshots were taken without access to Wikimedia, so cards show initials where the live site loads portraits.

## What's inside

- Search that forgives accents, other spellings and small typos, and shows only people from Wikipedia
- Browse by field, by period and by birthplace
- Profiles with timeline, documented connections, sources and portrait licence links
- A private journal of favourites and notes, stored in your browser, with download and restore
- An About section on selection, sources, licences, accuracy and privacy
- A turning ring chart where each point is a person and each ring is a field
- A daily pick, a surprise button and a count of the lives you have opened, kept on your device
- Light and dark themes
- Hand-drawn doodles; motion is off when the device asks for reduced motion
- Layout and sizes based on the golden ratio and the Fibonacci sequence

## Data and limitations

- Portraits are loaded live from Wikipedia as cards appear. Profile text, photos and dates are loaded from Wikipedia and Wikidata when a profile is opened. They are not copied into this repository or independently checked.
- Each profile links to its source article. Check it before relying on a fact.
- A network connection is needed to load profiles.

## Run locally

```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080>. Opening `index.html` straight from disk will not load the names, because browsers block a page on disk from reading `people.json`.

## Deploy to GitHub Pages

1. Put `index.html`, `styles.css`, `app.js` and `people.json` in the root of the `main` branch.
2. In the repository, open Settings, then Pages, and choose "Deploy from a branch", `main`, `/ (root)`.
3. Wait a minute or two, then reload the site.

When you change `styles.css`, `app.js` or `people.json`, raise the `?v=` number that refers to it (`index.html` for the first two, `app.js` for the third) so browsers do not reuse an old copy.

## Editing

There is no build step. Edit a file and reload.

| File | Contents |
| --- | --- |
| `index.html` | Page structure and security policy |
| `styles.css` | Styles |
| `app.js` | Everything the page does |
| `people.json` | The curated names, their fields and other spellings |

The small theme script inside `index.html` is allowed by its hash. If you change it, update that `sha256-` value too.

## Licence

The code is under the [MIT License](LICENSE). Profile text and data from Wikipedia and Wikidata are not covered; see [NOTICE](NOTICE).
