# Kaikki

A push-your-luck dice and card game for 2 to 10 players on one shared device.
Plain HTML, CSS and JavaScript, with no build step.

- Play locally: open `index.html` in a browser.
- Try it with other devices on your Wi-Fi: `python3 -m http.server 8000`, then open `http://<this computer's address>:8000`.
- Run the rule tests: `node --test`

| File | Contents |
|---|---|
| `game.js` | Rules and game state |
| `art.js` | Card and dice drawings |
| `app.js` | Screen and input |
| `link.js` | Connection between score keeper and deck |
| `style.css` | Look and layout |
| `vendor/` | PeerJS 1.5.5 and qrcode-generator 2.0.4, both MIT licensed |
