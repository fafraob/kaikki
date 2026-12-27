# Kaikki

A push-your-luck dice and card game for 2 to 10 players. *Kaikki* is Finnish for "all", and that is the goal: set aside all six dice.

**[Play it in your browser](https://fafraob.github.io/kaikki/)**, free, with no account.

<p>
  <img src="docs/on-screen.png" width="24%" alt="Echo card with rolled dice and the choice to bank 250 or roll on">
  <img src="docs/kaikki.png" width="24%" alt="Berries card after a Kaikki: 400 plus 400 makes 800">
  <img src="docs/northern-lights.png" width="24%" alt="Northern Lights card on a dark screen: keep it all">
  <img src="docs/tide.png" width="24%" alt="Tide card with a boat on the waves: plus or minus 1,000">
</p>

## An example turn

Anna's turn starts with a card: **Berries +400**. If she sets aside all six dice, she gets 400 extra points.

| Anna rolls | She sets aside | Her dice so far |
|---|---|---|
| 2 2 2 3 5 6 | the three 2s (200) and the 5 (50) | 250 |
| 1 4 | the 1 (100) | 350 |
| 5 | the 5 (50) | 400 |

All six dice are set aside: **Kaikki!** Her 400 points plus the bonus make **800**.

She could bank them now. But she risks a new card and draws **Echo ×2**, which doubles the whole turn if she gets another Kaikki.

| Anna rolls | She sets aside | Her dice so far |
|---|---|---|
| 1 1 1 3 4 6 | the three 1s (1,000) | 1,000 |
| 2 3 5 | the 5 (50) | 1,050 |
| 1 5 | both (150) | 1,200 |

**Kaikki again!** 800 + 1,200 = 2,000, doubled to **4,000**. This time she banks.

Had her last roll been 3 and 4, nothing would have scored and all of it would have been gone. That is the whole game: *one more roll, or stop now?*

## The short rules

- A single 1 scores 100 and a single 5 scores 50. Three of a kind in one roll score 100 times the number, and three 1s score 1,000.
- After each roll, set aside at least one scoring die. Then bank your points or roll the rest.
- If nothing scores, you lose the points of this turn.
- The first player to reach 6,000 wins. You can choose a different target.

| Card | In the deck | What it does |
|---|---|---|
| Berries | 25 | A Kaikki adds 200 to 600 points |
| Snowed In | 10 | Your turn is over and its points are lost |
| Echo | 5 | A Kaikki doubles the turn |
| Northern Lights | 5 | Six reels roll by themselves until nothing scores, and you keep every point. The more you win, the wilder the music and lights |
| Tide | 5 | A Kaikki gives you 1,000 and takes 1,000 from the leader |
| Trail | 5 | Collect 1 to 6 for 2,000 points |
| Midsummer | 1 | Two Kaikkis in a row win the game |

## The winner's card

In games to 6,000 points, the winner gets a card with their name, numbers, date and time, and can save it as a picture. There are 56 different cards from Common to Legendary, for example for 5 Kaikkis in one game, a comeback from 3,000 points behind, or 5,000 points in one turn. Five are secret, and about 1 win in 20 gives a golden version. How rare the achievements are was measured in 24,000 simulated games.

## Ways to play

- **On-screen dice, one device:** pass one phone, tablet or laptop around.
- **On-screen dice, everyone on their own phone:** the others join with a QR code, a link you send them, or a six-character code. You roll on your own phone, and everyone sees every roll live.
- **Your own dice:** roll at the table and type in the points. The app adds the bonuses.
- **Your own dice and two devices:** one shows the cards and scores, the other is for the score keeper.

## For developers

Plain HTML, CSS and JavaScript, with no build step.

- Play locally: open `index.html` in a browser.
- Try it with other devices on your Wi-Fi: `python3 -m http.server 8000`, then open `http://<this computer's address>:8000`.
- Run the rule tests: `node --test`
- When files change, raise `?v=` in `index.html` and `VERSION` in `app.js`, so browsers don't mix old and new files.

| File | Contents |
|---|---|
| `game.js` | Rules and game state |
| `art.js` | Card and dice drawings |
| `awards.js` | Which card the winner gets, and how rare it is |
| `cards.js` | The winner's cards, and saving them as a picture |
| `app.js` | Screen and input |
| `link.js` | Direct connection between devices |
| `room.js` | What the host sends to the other phones, and the checks on it |
| `lang.js` | English and German texts; the English text is the key |
| `sound.js`, `sounds/` | Sound effects and the recordings they use |
| `style.css` | Look and layout |
| `vendor/` | PeerJS 1.5.5 and qrcode-generator 2.0.4, both MIT licensed |
