# Almanac

A searchable collection of notable people and their stories.

**Live site:** https://digital-builds-in.github.io/Almanac/

![Almanac home screen](screenshot.png)

## What's inside

- Search that forgives accents, other spellings and small typos, and shows only people from Wikipedia
- Browse by field, by period and by birthplace
- Profiles with timeline, documented connections, sources and portrait licence links
- A private journal of favourites and notes, stored in your browser
- A turning ring chart where each point is a person and each ring is a field
- A daily pick, a surprise button and a count of the lives you have opened, kept on your device
- Light and dark themes
- Hand-drawn doodles; motion is off when the device asks for reduced motion
- Layout and sizes based on the golden ratio and the Fibonacci sequence
- Profile panels for each person
- Profiles compiled from Wikipedia and Wikidata

## Data and limitations

- Portraits are loaded live from Wikipedia as cards appear. Profile text, photos and dates are loaded from Wikipedia and Wikidata when a profile is opened. They are not copied into this repository or independently checked.
- Each profile links to its source article. Check it before relying on a fact.
- A network connection is needed to load profiles.

## Run locally

```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080>, or open `index.html` directly.

## Editing

`index.html` is generated. Edit the files in `src/` and rebuild:

```bash
python3 build.py
```

| File | Contents |
| --- | --- |
| `src/template.html` | Page structure |
| `src/styles.css` | Styles |
| `src/app.js` | Search, cards, portraits, ring chart, daily pick |
| `src/doodles.js` | Hand-drawn doodles |
| `src/theme.js` | Picks the theme before the page paints |
| `src/profile.js` | Profile dialog |
| `src/search.js` | Name matching |
| `src/explore.js` | History and birthplaces |
| `src/journal.js` | Favourites and notes |
| `src/aliases.json` | Other names and spellings |
| `src/people.json` | The curated names |
| `build.py` | Joins them into `index.html` |

## Licence

The code is under the [MIT License](LICENSE). Profile text and data from Wikipedia and Wikidata are not covered; see [NOTICE](NOTICE).
