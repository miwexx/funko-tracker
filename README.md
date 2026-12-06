# Funko Tracker (PWA)

Personal Funko Pop collection tracker for iPhone.

## Features
- Add Pops by photo: AI reads name, box number, movie/anime/show, rarity and variant
- **Bulk import**: pick many photos at once; they are scanned one by one and flagged REVIEW until you confirm each
- **Barcode scan**: photograph the box UPC; stored on the item, flags duplicates, enables an eBay search by UPC, and tries a best-effort name lookup (UPCitemdb trial API)
- Rarity includes Chase, Glow, Flocked, Metallic, Exclusive, etc.
- One-tap eBay **sold** search built from the item details (chase-aware: adds `chase` for chases, excludes it for regular figures)
- Log sold prices; value = median of the latest 5 comps; collection value and gain vs. paid
- Works offline (barcode library loads from the web on first use); data stays on your phone (localStorage). Export/Import JSON backup

## Install
1. Repo Settings > Pages > Deploy from branch `main` / root
2. Open `https://<user>.github.io/funko-tracker/` in **Safari** on iPhone
3. Share > Add to Home Screen
4. Open Settings (gear) and paste your OpenAI API key for photo scanning

## Notes
- eBay does not offer a public sold-listings API, so prices are entered by you from the eBay results page.
- Always verify the AI result (especially number and chase) before saving. A UPC often does not distinguish a chase from the regular figure.
- Bulk scanning needs the screen kept open and uses your OpenAI credits per photo.
- iOS can clear PWA storage if unused for a long time; use Export regularly.
