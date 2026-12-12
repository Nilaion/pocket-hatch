====================================================================
POCKET HATCH: ELEMENTAL FRIENDS — QUICK START & DEPLOYMENT GUIDE
====================================================================

1. TEST IMMEDIATELY ON YOUR COMPUTER (NO SETUP NEEDED)
   - Unzip this folder anywhere on your PC.
   - Double-click `index.html` to open in Chrome / Edge.
   - The game starts in Demo / Offline Mode with all 152+ custom sprites,
     audio melodies, 18 Elemental Pets, 5 God Pets, Aethelgard, 18 Items,
     10 Avatar Frames, 2 Personal Rooms, 4 Adventure Maps, and Teacher Dashboard!
   - Default Teacher PIN: 1234

2. PUBLISH ONLINE FOR YOUR 50 STUDENTS (GITHUB PAGES — FREE)
   - Create a free account at https://github.com
   - Create a New Public Repository (e.g. `pocket-hatch`)
   - Upload ALL files and the `assets/` folder from this zip into the repository.
   - Go to Settings -> Pages -> Source: Deploy from branch `main` / `/ (root)` -> Save.
   - Your fixed class link will be: https://<your-username>.github.io/pocket-hatch/

3. ENABLE GMAIL LOGIN & REALTIME CLASSROOM SYNC (FIREBASE — FREE)
   - Go to https://console.firebase.google.com/ -> Add Project.
   - Enable Authentication -> Sign-in method -> Google.
   - Enable Firestore Database -> Start in test mode.
   - Go to Project Settings -> Your Apps -> Web App (`</>`) -> Copy `firebaseConfig`.
   - Open `firebase-config.js`, paste your config, and add your Teacher Gmail
     to `window.TEACHER_EMAILS`.
   - Re-upload `firebase-config.js` to GitHub. Done!

4. HOW TO REPLACE MAPS OR SPRITES LATER
   - Simply replace any image in `assets/maps/`, `assets/rooms/`, or `assets/pets/`
     with the exact same filename (or paste a custom URL inside Teacher Dashboard -> Custom Backgrounds).
