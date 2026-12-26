ISRC SONG FINDER
================

Project contents
- index.html: page structure and SEO metadata
- style.css: responsive neon cinematic design and animations
- script.js: search UI and one-tap ISRC copy
- netlify/functions/search.js: Deezer song search function
- netlify.toml: Netlify build/function configuration
- package.json: project metadata
- robots.txt: crawler access
- assets/: logo, favicon and placeholder artwork

MUSIC DATA
Song search uses the public Deezer API. It needs no API key or environment variables.

LOCAL TESTING
- Install Node.js.
- In this project folder, run: npm install -D netlify-cli
- Then run: npx netlify dev

USAGE
1. Search for a song or artist.
2. Check title, artist and artwork to select the correct recording.
3. Press COPY ISRC. It copies ISRC: followed by the 12-character code.
4. Open Instagram -> Add music -> paste into the music search field and see whether the track appears.

LIMITATIONS
- Deezer API access is subject to Deezer's developer terms (non-commercial use) and request limits: https://developers.deezer.com/termsofuse
- Not every track necessarily has an ISRC in the returned metadata.
- Instagram's catalogue and search behaviour vary by country, rights and licensing. An ISRC search is not guaranteed to find a track on Instagram.
- This project is not affiliated with Deezer, Instagram or Meta.
- The site itself can be hosted on Netlify's free tier within its current usage limits; third-party API policies and limits still apply.
