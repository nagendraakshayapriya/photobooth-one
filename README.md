# Booth No. 1

Open the link, pick a light color, take 4 shots (the screen flashes your color), and your strip joins one shared wall beside everyone else's. No sign-in, no accounts: the link is all you need.

Files: `index.html`, `app.js`, `firebase-config.js`, `firestore.rules`, `README.md`

## 1. Firebase (free), only Firestore needed
1. https://console.firebase.google.com > Add project (Analytics off).
2. **Build > Firestore Database > Create database** (production mode, any region).
3. **Firestore > Rules**: paste all of `firestore.rules` > **Publish**.
4. **Project settings (gear) > General > Your apps > Web `</>`**: register an app and copy the config.
   No Authentication setup is needed.

## 2. Add your config
Open `firebase-config.js` and replace the `PASTE...` values. It must start with `window.FIREBASE_CONFIG = {`.

## 3. GitHub Pages
1. Upload all files to the repo root (the files, not a folder).
2. Settings > Pages > Deploy from a branch > `main` / `(root)` > Save.
3. Your link: `https://YOUR-USERNAME.github.io/REPO-NAME/`. Send it to everyone.

## Security
- Strips can only be added, never edited or deleted from the website. They are size-capped and shape-checked by `firestore.rules`. Everything else is denied.
- Names are inserted as plain text, and only JPEG images are shown. A Content-Security-Policy limits which scripts can run.
- Because there are no accounts, anyone who has the link can post a strip. To remove one or clear the wall, open Firebase console > Firestore > `strips` and delete documents.
- To limit spam, you can turn on Firebase App Check later.
