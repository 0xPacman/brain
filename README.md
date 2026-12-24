# Brainful

A local-first space to check in, breathe, focus, and write. Visit [Brainful](https://brainful.0xpacman.com/) or run it on your computer.

## Local use

On Windows, double-click **Start-Brainful.cmd** with Node.js 22 or newer installed. Leave the terminal open and visit [Brainful](http://127.0.0.1:4288/). Close the terminal to stop the server. On other systems, run `npm start` from this directory. No package installation is necessary.

Run `npm run build` and open **Brainful.html** for the standalone version. It includes the app, illustrations and built-in recordings. Storage for a local file can vary by browser. Keep using the same browser and URL for consistent history.

## Using the app

- Choose a face on Today to record a mood. Undo removes the latest check-in. Select a day for its summary.
- Breathe guides four patterns with adjustable cycle counts. Focus includes custom durations, breaks and a short task list. A running timer survives navigation and reloads.
- Journal saves a new draft as you type. Save an entry to include it in your history, then search or mark it as a favorite.
- Insights shows the last 7 or 30 days. Choose a metric and then a date to see the recorded activity.
- Select **Radio** in the header. **Nature Mix** plays a continuous four-minute loop with gentle transitions. You can also play rain, waves or birds separately. Use the volume slider and optional 15, 30 or 60 minute sleep timer. Playback continues as you navigate. Use the stop button in the header to end it. Closing or reloading the page also stops playback.
- **Live radio** connects to [myNoise](https://mynoise.net/radios.php) or [Birdsong.fm](https://www.birdsong.fm/) for personal listening. These optional streams require internet access. The provider receives a connection directly from your browser. If the feed fails or takes too long to connect, playback switches to the matching built-in recording. Switching sounds preserves the timer deadline.
- Use Settings for the greeting, accent, dark theme, reduced motion and JSON backups. The backup contains personal journal text, so keep it private. Restore replaces local data after confirmation.

The app reads the original `brainful.v2.` keys at the same origin. Local previews, the public site, different ports and different browsers have separate storage. It never downloads entries from another origin.

## Recording credits

The three built-in field recordings are [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), prepared for looping by [Moonseal](https://github.com/twtrubiks/moonseal/blob/main/public/audio/README.md). The original Freesound contributors are Silencyo (Rain on Window Reverberant, 81818), Rmutt (oceanwaves-10, 156598), and SamsterBirdies (Birds singing, Dawn chorus, 578523). Nature Mix joins these recordings with six-second crossfades and balances the level of the ocean recording.

## Development

Edit the modules and styles in `public/`. Run `npm test` for data and view checks, and `npm run build` to regenerate the standalone HTML. The static site uses `public/` directly. The existing Cloudflare configuration and crawler file are retained.
