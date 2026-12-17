# Puff

[Visit the official website](https://puff-site-chi.vercel.app/) · [Privacy Policy](https://puff-site-chi.vercel.app/privacy/) · [Terms & Conditions](https://puff-site-chi.vercel.app/terms/)

![Puff racing through a sunlit reef](public/art/share.jpg)

A little pufferfish escapes a sushi restaurant. Help him dodge traps, bounce off sharks and see how far he can swim.

This is the public **website** for the upcoming mobile game by Plume & Throttle. It includes a captioned, 22-second gameplay preview recorded in a development build, a boost you can try in your browser and five paintings from Puff’s story.

## Run locally

From the repository root with Python 3 installed, run

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open [localhost](http://127.0.0.1:8000/) in a browser. The site uses plain HTML, CSS and JavaScript. It needs no packages, API keys or build step. Serve `public/` at the root so paths work on every page.

## Check a change

- Try a phone viewport and a wide screen. Use the menu and the keyboard to visit each section.
- Select **Watch gameplay** and enable English captions. Press Escape to close the player. If you opted into music, it should resume.
- Under **How to play**, hold the button with a pointer, Space or Enter. Release it to boost. A quick tap demonstrates the whole move.
- Swipe through the story or focus the gallery and use the arrow keys. Try the FAQ, legal links and the motion control in the footer.
- With JavaScript off, the video links should open the MP4 directly and the story should scroll horizontally.

## Publishing

Vercel serves `public/` using the headers and routing in `vercel.json`. The production branch is `main`. Keep the launch message, the FAQ, the share image and the two legal pages in sync as the game changes.

## Credits

The icon, painted lettering, character poses, illustrated panels, gameplay and soundtrack come from Puff. The opening reef extends the game’s shallow-water artwork with AI-assisted scenery. The page hosts its fonts, audio and video locally.

[Manrope](public/fonts/manrope-license.txt) is distributed under the SIL Open Font License 1.1. Puff’s soundtrack uses CC0 instruments and sound effects, including [Versilian Community Sample Library](https://github.com/sgossner/VCSL), [jSteelDrum](https://github.com/jlearman/jSteelDrum1), [FreePats Kalimba](https://freepats.zenvoid.org/Ethnic/kalimba.html) and [BMacZero’s bubbles](https://opengameart.org/content/bubble-sound-effects).

© 2026 Plume & Throttle. The studio and its licensors retain rights in the game and its materials. Third-party assets retain their respective licenses.
