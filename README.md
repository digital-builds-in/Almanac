# Almanac

A searchable collection of notable people and their stories.

**Live site:** https://digital-builds-in.github.io/Almanac/

![Almanac home screen](screenshot.png)

## What's inside

- Search by name or browse by field
- Profile panels for each person
- Profiles compiled from Wikipedia and Wikidata

## Data and limitations

- Profile text, photos and dates are loaded live from Wikipedia and Wikidata when a profile is opened. They are not copied into this repository or independently checked.
- Each profile links to its source article. Check it before relying on a fact.
- A network connection is needed to load profiles.

## Run locally

```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080>. No build step.

## Licence

The code is under the [MIT License](LICENSE). Profile text and data from Wikipedia and Wikidata are not covered; see [NOTICE](NOTICE).
