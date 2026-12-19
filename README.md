# Dandy's World Toon Archive

This is a website about Dandy's World, a horror game in Roblox. My website acts as a "Toon Archive," detailing stats, abilities, and information about the playable and nonplayable toons in the game.

The Firebase setup and prompt was completed during class with the help of Co-Pilot.

A static, vanilla JavaScript site backed by Firebase Authentication and the Firebase Realtime Database. It can be hosted on GitHub Pages; images are entered as URLs and are not uploaded to Firebase Storage.

## Firebase setup

1. Create a Firebase project and register a web app.
2. Enable **Authentication → Sign-in method → Email/Password**, then create the publisher account under **Authentication → Users**.
3. Create a Realtime Database and copy its URL.
4. Replace the sample values in `js/firebase.js` with the web app configuration and your Realtime Database URL.
5. In Realtime Database **Rules**, publish the contents of `database.rules.json`. This permits public reads for the archive and requires a signed-in Firebase user for writes.
6. Add your GitHub Pages site origin to Firebase Authentication's **Authorized domains** if it is not already listed.

The database uses `/rarities/{id}` and `/toons/{id}`. New records include an `id` matching their Realtime Database key. The publisher is the authenticated Firebase account, not a separate database collection.

## Run and deploy

Because the pages use JavaScript modules and Firebase's CDN modules, test them through a local web server rather than opening the HTML files directly. Publish the project root using GitHub Pages after adding the Firebase configuration.
