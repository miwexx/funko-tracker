# Funko Tracker (PWA)

Personal Funko Pop collection tracker for iPhone. Runs on free tiers only.

## Features
- Add Pops by photo: AI reads name, box number, movie/anime/show, rarity and variant (Google Gemini free tier by default, OpenAI optional)
- Bulk import with a REVIEW queue, barcode scan, chase-aware eBay sold search
- Paste the eBay sold page text to get the average of the latest 10 sold prices (highest and lowest dropped when 6 or more), plus median and range
- Local storage in IndexedDB (fits hundreds of Pops with photos)
- Optional cloud backup and sync with Firebase Firestore (Spark plan) using email and password sign-in
- Swipe from the left edge or tap Back to leave any screen

## Install
1. Repo Settings > Pages > Deploy from branch `main` / root
2. Open `https://<user>.github.io/funko-tracker/` in Safari on iPhone
3. Share > Add to Home Screen
4. Settings (gear): paste a free Gemini API key from Google AI Studio

## Firebase setup (optional)
1. Create a project at the Firebase console (Spark plan, no card)
2. Build > Authentication > Sign-in method > enable Email/Password, then add one user
3. Build > Firestore Database > create (production mode)
4. Firestore > Rules, publish:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```
5. Project settings > Your apps > Web app: copy the firebaseConfig block into the app Settings, with the email and password from step 2

## Notes
- eBay has no open sold-listings API, so sold prices come from the page text you paste.
- Verify AI results (especially number and chase) before saving.
- The Gemini free tier has rate limits; bulk import waits a few seconds between photos.
