# SpringScope

An interactive guide to Spring Boot using a fictional bookstore. Every topic has two simulated traces, code excerpts, expandable explanations, a question and a link to the relevant Spring documentation. The examples illustrate selected framework behavior and omit project scaffolding.

## Run locally

With Python 3 installed, run `python -m http.server 5174 --directory dist --bind 127.0.0.1` in this directory and open [SpringScope](http://127.0.0.1:5174/). Any static server serving `dist` works. ES modules need HTTP. No dependency installation or Java runtime is required.

## Controls

- Choose a topic in the sidebar or open the menu on narrow screens. Ctrl+K or Cmd+K searches names, explanations and snippets.
- Select the scenario in the top left of a scene. Play or pause, change speed, or use Left and Right to move between steps. The segments in the player jump directly to a step.
- Hover over a landmark or focus it with Tab for a preview. Click or tap to select the step. Switch to Code to see the current snippet.
- Bookmarks, the color theme and completed topics are saved in localStorage in the current browser for the current origin. No personal data is collected by the application.

## Implementation

All site assets are in `dist`. `lessons.js` contains the lesson data. `world.js` draws the landscapes and sprites on low-resolution canvases. `app.js` manages the controls, SVG routes and Web Animations API playback. `styles.css` contains the responsive layouts, light and dark palettes and reduced motion overrides. The icon set and Inter font are bundled with their licenses under `dist/assets`.

Run `node checks.mjs` with Node 24 to check scenario structure, content, quiz answers, referenced icons and drawing routines. No browser or build tools are needed for those checks.
