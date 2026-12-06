# Funko Tracker (PWA)

Personal Funko Pop collection tracker for iPhone.

## Features
- Add Pops by photo: AI reads name, box number, movie/anime/show, rarity and variant
- Rarity includes Chase, Glow, Flocked, Metallic, Exclusive, etc.
- One-tap eBay **sold** search built from the item details (chase-aware: adds `chase` for chases, excludes it for regular figures)
- Log sold prices; value = median of the latest 5 comps; collection value and gain vs. paid
- Works offline; data stays on your phone (localStorage). Export/Import JSON backup

## Install
1. Repo Settings > Pages > Deploy from branch `main` / root
2. Open `https://<user>.github.io/funko-tracker/` in **Safari** on iPhone
3. Share > Add to Home Screen
4. Open Settings (gear) and paste your OpenAI API key for photo scanning

## Notes
- eBay does not offer a public sold-listings API, so prices are entered by you from the eBay results page.
- Always verify the AI result (especially number and chase) before saving.
- iOS can clear PWA storage if unused for a long time; use Export regularly.
