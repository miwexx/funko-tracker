# Funko Tracker (PWA)

Personal Funko Pop collection tracker for iPhone.

## Features
- Add Pops by photo: AI reads name, box number, movie/anime/show, rarity and variant
- Bulk import: pick many photos at once; they are scanned one by one and flagged REVIEW until you confirm each
- Barcode scan: photograph the box UPC; flags duplicates and enables an eBay search by UPC
- eBay sold search built from the item details (chase-aware: adds `chase` for chases, excludes it for regular figures)
- Paste the eBay sold page text and the app extracts the sold prices and dates, then shows the average of the latest 10 (highest and lowest dropped when there are 6 or more), plus median and range
- Collection value and gain vs. paid
- Swipe from the left edge (or tap Back) to leave any screen
- Works offline; data stays on your phone (localStorage). Export/Import JSON backup

## Install
1. Repo Settings > Pages > Deploy from branch `main` / root
2. Open `https://<user>.github.io/funko-tracker/` in **Safari** on iPhone
3. Share > Add to Home Screen
4. Open Settings (gear) and paste your OpenAI API key for photo scanning

## Notes
- eBay has no open sold-listings API (Marketplace Insights is restricted to approved partners), so sold prices come from the page text you paste.
- Always verify the AI result (especially number and chase) before saving.
- iOS can clear PWA storage if unused for a long time; use Export regularly.
