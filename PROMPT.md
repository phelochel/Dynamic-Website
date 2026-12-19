# Write a good prompt

We are using Firebase and vanilla JavaScript.
We are deploying our website to Github pages.
We are using the Firebase SDK using their CDN.

We are using the Firebase Realtime Database.
We are using Email/Password with Firebase Authentication.

We are going to manually upload images to the GitHub repo, and manually copy the image URLs
into our CMS.

The database structure is:

rarities
- id
- name
- color (hex code, used to theme the toon cards)
- description

toons
- id
- name
- image
- role (Support, All-Rounder, Distractor, Survivalist, Extractor, or NPC)
- active_ability
- passive_ability
- description
- wiki_url
- rarity_id

Playable toons must have either an active or passive ability. Main Character toons may have both. NPCs have no abilities and use the editable description preset "Lethal toons are not playable and do not have abilities."

Use the following file structure:

root
- css (folder)
- js (folder)
- index.html (public list of dandy's world toons)
- login.html
- admin.html

The home page is index.html, this will just be a public list of Dandy's World toons.

The login.html page will use Firebase Authentication to login using email and password.

The admin.html page will have a dashboard for logged in users to manage publishers and Dandy's World toons. Each need a list, add, edit, and delete.

When adding images to publishers or Dandy's World toons, just provide a text for me to enter a URL.
We are not using a browse button or Firebase Storage.