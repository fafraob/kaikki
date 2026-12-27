/* English and German. The English text is the key, so the code stays readable. Every device chooses for itself. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Lang = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DE = {
    // Top bar and dialogs
    'Rules': 'Regeln', 'Leave': 'Verlassen', 'Deck': 'Karten', 'Phones': 'Handys', 'New': 'Neu', 'New game': 'Neues Spiel', 'Close': 'Schließen', 'Shuffle': 'Mischen', 'Cancel': 'Abbrechen',
    'Sound': 'Ton', 'Sound on': 'Ton an', 'Sound off': 'Ton aus', 'Tap to turn the sound on': 'Für den Ton hier tippen',
    'Card deck: {0}': 'Kartenstapel: {0}', 'Phones: show the code': 'Handys: Code anzeigen',
    'Connect the card deck': 'Kartenstapel verbinden', 'Connect the phones': 'Handys verbinden',
    'This copy of Kaikki is open from this computer only. A second window here can join with the code. To use another device, open the page through this computer’s network address.': 'Diese Kopie von Kaikki ist nur auf diesem Computer offen. Ein zweites Fenster hier kann mit dem Code beitreten. Für ein anderes Gerät öffne die Seite über die Netzwerkadresse dieses Computers.',
    'Lost your place? Scan this or open the link again with the same phone, or open Kaikki there, tap “Join with a code” and enter it. New people can watch.': 'Rausgeflogen? Scanne den Code oder öffne den Link noch einmal mit demselben Handy. Oder öffne dort Kaikki, tippe auf „Mit Code beitreten“ und gib ihn ein. Wer neu dazukommt, kann zuschauen.',
    'Scan this with the second device, or open Kaikki there, tap “Use as card deck” and enter the code.': 'Scanne das mit dem zweiten Gerät. Oder öffne dort Kaikki, tippe auf „Als Kartenstapel verwenden“ und gib den Code ein.',
    'Send link': 'Link senden', 'Copy link': 'Link kopieren', 'Link copied': 'Link kopiert', 'Copy this link:': 'Kopiere diesen Link:',
    'Play Kaikki with me:': 'Spiel Kaikki mit mir:', 'Open this as the Kaikki card deck:': 'Öffne das als Kartenstapel für Kaikki:',
    'Play without connecting': 'Ohne Verbindung spielen', 'Use as card deck': 'Als Kartenstapel verwenden', 'Use without connecting': 'Ohne Verbindung verwenden', 'Connect': 'Verbinden',
    'Join a game': 'Einem Spiel beitreten', 'Code from the score keeper’s device': 'Code vom Gerät mit dem Punktestand', 'Code from the phone that started the game': 'Code vom Handy, das das Spiel gestartet hat',
    'The code has 6 letters and numbers.': 'Der Code hat 6 Buchstaben und Zahlen.',
    'Leave this game?': 'Dieses Spiel verlassen?', 'The current scores will be lost.': 'Der aktuelle Punktestand geht verloren.', 'Keep playing': 'Weiterspielen', 'Leave game': 'Spiel verlassen',
    // Connection
    'Connecting…': 'Verbinde …', 'Waiting for the deck': 'Warte auf den Kartenstapel', 'Looking for the score keeper…': 'Suche das andere Gerät …', 'No connection. Trying again…': 'Keine Verbindung. Neuer Versuch …', 'Connected': 'Verbunden',
    'Different versions. Reload this page on all devices.': 'Verschiedene Versionen. Lade die Seite auf allen Geräten neu.', 'Connection lost. Trying again…': 'Verbindung verloren. Neuer Versuch …',
    'Not connected: {0}': 'Nicht verbunden: {0}', 'Everyone is connected': 'Alle sind verbunden',
    // Start page
    'Who’s playing?': 'Wer spielt mit?', 'Has someone already started a game?': 'Hat schon jemand ein Spiel gestartet?', 'Join with a code': 'Mit Code beitreten',
    'Type your own name. Players without a phone can play on this one.': 'Gib deinen eigenen Namen ein. Wer kein Handy hat, kann auf diesem mitspielen.', 'Type your name, then choose below how the others play.': 'Gib deinen Namen ein und wähle unten, wie die anderen mitspielen.', 'Add 2 to 10 players.': 'Für 2 bis 10 Personen.',
    'Drag the handles to change the turn order.': 'Ziehe an den Griffen, um die Reihenfolge zu ändern.', 'The turn order is shuffled when the game starts.': 'Die Reihenfolge wird beim Start gemischt.',
    'Move player {0}, use the up and down arrow keys': 'Person {0} verschieben, mit den Pfeiltasten nach oben und unten', 'On their phone': 'Am eigenen Handy', 'Not connected': 'Nicht verbunden', 'Player {0}': 'Spieler {0}', 'Player': 'Spieler', 'Remove player {0}': 'Person {0} entfernen', '{0} is now number {1}': '{0} ist jetzt Nummer {1}',
    'Add player': 'Person hinzufügen', 'Add player without a phone': 'Person ohne Handy hinzufügen',
    'Dice': 'Würfel', 'On screen': 'Am Bildschirm', 'Kaikki rolls for you': 'Kaikki würfelt für euch', 'Your own': 'Eigene', 'Roll real dice, type in the points': 'Echte Würfel, Punkte eintippen',
    'Share this one': 'Ein Gerät', 'Pass it around': 'Zum Weitergeben', 'One each': 'Alle am eigenen', 'The others join with a link or code': 'Die anderen kommen mit Link oder Code dazu',
    'Cards': 'Karten', 'This device': 'Dieses Gerät', 'Cards and scores together': 'Karten und Punkte zusammen', 'Second device': 'Zweites Gerät', 'This one only keeps score': 'Dieses zählt nur die Punkte', 'You’ll get a code to connect the second device when you start.': 'Beim Start bekommst du einen Code für das zweite Gerät.',
    'Points to win': 'Punkte zum Sieg', '500 fewer points': '500 Punkte weniger', '500 more points': '500 Punkte mehr', 'The winner gets a card.': 'Wer gewinnt, bekommt eine Karte.', 'No winner’s card: only games to {0} have one.': 'Keine Siegerkarte: Die gibt es nur bei Spielen bis {0}.',
    'Choose one phone or one each': 'Wähle oben, wie ihr spielt', 'Waiting for players': 'Warte auf Mitspielende', 'Start game': 'Spiel starten', 'Keeping score on another device?': 'Zählt ein anderes Gerät die Punkte?',
    'Invite the other phones': 'Die anderen Handys einladen', 'This copy of Kaikki is open from this computer only. To let phones join, open the page through its web address.': 'Diese Kopie von Kaikki ist nur auf diesem Computer offen. Damit Handys beitreten können, öffne die Seite über ihre Webadresse.',
    'Scan this with the other phones, or tap “Join with a code” there:': 'Scanne das mit den anderen Handys oder tippe dort auf „Mit Code beitreten“:', 'Not in the same room? Send them the link.': 'Nicht im selben Raum? Schick ihnen den Link.', 'Joined: {0}': 'Dabei: {0}', 'Nobody has joined yet.': 'Noch niemand ist dabei.',
    'Code {0}. Kaikki has to stay open on the phone that started the game.': 'Code {0}. Kaikki muss auf dem Handy offen bleiben, das das Spiel gestartet hat.', 'Change code': 'Code ändern', 'You': 'Du', 'You’re in, {0}!': 'Du bist dabei, {0}!',
    'The game starts when the host taps “Start game”. First to {0} wins.': 'Es geht los, sobald am ersten Handy auf „Spiel starten“ getippt wird. Wer zuerst {0} Punkte hat, gewinnt.', 'Change name': 'Namen ändern', 'What’s your name?': 'Wie heißt du?', 'Your name': 'Dein Name', 'This game is full': 'Dieses Spiel ist voll', 'Join the game': 'Mitspielen', 'Already in': 'Schon dabei',
    // Cards
    'Berries': 'Beeren', 'Echo': 'Echo', 'Snowed In': 'Eingeschneit', 'Northern Lights': 'Nordlicht', 'Tide': 'Gezeiten', 'Trail': 'Wanderweg', 'Midsummer': 'Mittsommer',
    'Set aside all six dice to add {0} points.': 'Lege alle sechs Würfel heraus und du bekommst {0} Punkte dazu.', 'Set aside all six dice to double this turn’s points.': 'Lege alle sechs Würfel heraus und die Punkte dieser Runde zählen doppelt.',
    'Turn over': 'Vorbei', 'Your turn ends here and its points are lost.': 'Du bist nicht mehr dran und die Punkte dieser Runde sind weg.', 'Keep it all': 'Alles deins', 'Keep rolling until nothing scores. You keep every point!': 'Würfle, bis nichts mehr zählt. Du behältst alle Punkte!',
    'Set aside all six: +{0} for you, −{0} for the leader. No stopping.': 'Alle sechs heraus: +{0} für dich, −{0} für Platz eins. Aufhören geht nicht.', 'Collect 1, 2, 3, 4, 5 and 6 for {0} points. No stopping.': 'Sammle 1, 2, 3, 4, 5 und 6 für {0} Punkte. Aufhören geht nicht.',
    'Win it all': 'Alles oder nichts', 'Set aside all six dice twice in a row to win the game. No stopping.': 'Lege zweimal hintereinander alle sechs Würfel heraus und du gewinnst das Spiel. Aufhören geht nicht.',
    '25, five each of 200 to 600': '25, je fünf von 200 bis 600', 'Adds the points shown if you set aside all six dice.': 'Bringt die gezeigten Punkte dazu, wenn du alle sechs Würfel herauslegst.', 'Kaikki! 1 of 2': 'Kaikki! 1 von 2',
    // How a turn ended
    ' {0} loses {1}.': ' {0} verliert {1}.', ' {0} points lost.': ' {0} Punkte verloren.', '{0} banks {1}.': '{0} sichert {1}.', 'The lights fade. {0} keeps {1}.': 'Das Licht erlischt. {0} behält {1}.', '{0} is snowed in.': '{0} ist eingeschneit.', '{0} is skipped.': '{0} setzt aus.',
    'Nothing scores for {0}.': 'Nichts zählt für {0}.', '{0} loses the {1} from this turn.': '{0} verliert die {1} aus dieser Runde.', '{0} gets no points.': '{0} bekommt keine Punkte.', 'The order was shuffled.': 'Reihenfolge gemischt.',
    // What to do now
    'Nice!': 'Schön!', 'Great!': 'Super!', 'Wow!': 'Wow!', 'Incredible!': 'Unglaublich!', 'Unstoppable!': 'Unaufhaltbar!', '{0}’s free rolls': 'Freiwürfe für {0}', 'Kaikki! All six roll again.': 'Kaikki! Alle sechs rollen wieder.',
    '{0}’s phone is not connected.': 'Das Handy von {0} ist nicht verbunden.', '{0} is choosing dice.': '{0} wählt Würfel aus.', '{0} is about to roll.': '{0} würfelt gleich.', 'Your turn, {0}. Start your free rolls!': 'Du bist dran, {0}. Starte deine Freiwürfe!', 'Your turn, {0}. Roll the dice.': 'Du bist dran, {0}. Würfle!',
    'Points go in steps of 50.': 'Punkte gehen in 50er-Schritten.', 'One down! One more Kaikki wins the game.': 'Einer geschafft! Noch ein Kaikki gewinnt das Spiel.', '{0}, two Kaikkis in a row win the game.': '{0}, zwei Kaikkis hintereinander gewinnen das Spiel.', '{0}, get a Kaikki or lose it all.': '{0}, schaffe ein Kaikki oder alles ist weg.',
    '{0}, roll until nothing scores, then bank it all.': '{0}, würfle, bis nichts mehr zählt, und sichere dann alles.', '{0} will lose {1}.': '{0} verliert dann {1}.', '{0} will each lose {1}.': '{0} verlieren dann je {1}.', ' and ': ' und ', '{0}, type in the points of your turn.': '{0}, tippe die Punkte deiner Runde ein.', '{0}, type in what your dice score on this card.': '{0}, tippe ein, was deine Würfel bei dieser Karte zählen.',
    'With a Kaikki: {0}.': 'Mit einem Kaikki: {0}.', ' Only six dice can score that.': ' Das geht nur mit sechs Würfeln.', 'Too low for a Kaikki, which scores at least 300.': 'Zu wenig für ein Kaikki, das zählt mindestens 300.', 'Six dice can’t score exactly that.': 'Genau das geht mit sechs Würfeln nicht.', 'Your dice can’t score that on one card.': 'Das geht mit deinen Würfeln bei einer Karte nicht.',
    'Kaikki! Once more to win the game.': 'Kaikki! Noch einmal und du gewinnst.', 'Kaikki! Roll all six again.': 'Kaikki! Würfle wieder mit allen sechs.', '{0}, start your free rolls!': 'Los geht’s, {0}!', '{0}, roll the dice.': '{0}, würfle!', '{0}, one more Kaikki wins the game!': '{0}, noch ein Kaikki gewinnt das Spiel!',
    'Bank your points or roll on.': 'Sichere deine Punkte oder würfle weiter.', 'Roll on. You can’t stop yet.': 'Würfle weiter. Aufhören geht noch nicht.', 'Tap the new numbers to set them aside.': 'Tippe auf die neuen Zahlen, um sie herauszulegen.', 'Tap the dice you want to set aside.': 'Tippe auf die Würfel, die du herauslegen willst.',
    // Dice and buttons
    'Rolled dice': 'Gewürfelt', '{0}, set aside': '{0}, herausgelegt', '{0}, scores': '{0}, zählt', 'Set aside {0}': '{0} herauslegen', 'Undo': 'Zurück', 'Points this turn': 'Punkte dieser Runde', 'Delete last digit': 'Letzte Ziffer löschen', 'Tides completed this turn: {0}': 'Geschaffte Gezeiten-Karten in dieser Runde: {0}', 'Midsummer win': 'Mittsommer-Sieg',
    '{0}, locked': '{0}, fest', 'Put back {0}': '{0} zurücklegen', 'Set aside': 'Herausgelegt', 'Free roll {0}': 'Freiwurf {0}', 'Next: {0}': 'Weiter: {0}', 'Skip turn': 'Überspringen', 'Play for {0}': 'Für {0} spielen', 'Waiting for {0}. The host can step in.': 'Warte auf {0}. Das erste Handy kann übernehmen.', '{0}’s turn': '{0} ist dran',
    'Bank {0}': '{0} sichern', 'Bank': 'Sichern', 'No points': 'Keine Punkte', 'Second Kaikki: win!': 'Zweites Kaikki: Sieg!', 'First Kaikki': 'Erstes Kaikki', 'Start free rolls': 'Freiwürfe starten', 'Roll six dice': 'Sechs Würfel werfen', 'Risk a new card': 'Neue Karte riskieren', 'Roll 1 die': '1 Würfel werfen', 'Roll {0} dice': '{0} Würfel werfen', 'Roll again': 'Noch einmal werfen',
    'Current player': 'Wer dran ist', 'Current card': 'Aktuelle Karte', 'Your turn': 'Du bist dran', 'This turn': 'Diese Runde', 'Scores': 'Punktestand', 'Previous': 'Vorige', 'Next card': 'Nächste Karte', 'Code {0}. Keep the game open on the score keeper’s device.': 'Code {0}. Das Spiel muss auf dem Gerät mit dem Punktestand offen bleiben.',
    // The end
    '{0} wins': '{0} gewinnt', 'Two Kaikkis in a row on the Midsummer card.': 'Zwei Kaikkis hintereinander bei der Mittsommer-Karte.', 'First to {0}, with {1} points in the last turn.': 'Als Erstes bei {0}, mit {1} Punkten in der letzten Runde.', 'Winner’s cards are only for games to {0}.': 'Siegerkarten gibt es nur bei Spielen bis {0}.',
    'Save card to photos': 'Karte in Fotos sichern', 'Download card': 'Karte herunterladen', 'The picture could not be made.': 'Das Bild konnte nicht erstellt werden.', 'The host can start another game.': 'Am ersten Handy kann ein neues Spiel gestartet werden.', 'Change players': 'Andere Namen', 'Play again': 'Noch einmal', 'A golden version! Only about 1 in 20 winners gets one.': 'Eine goldene Karte! Die gibt es nur bei etwa jedem 20. Sieg.',
    'Every win': 'Bei jedem Sieg', 'About 1 in {0} wins': 'Etwa bei 1 von {0} Siegen', 'A secret card': 'Eine geheime Karte', 'Golden {0}': '{0} in Gold', '{0} card, {1}: {2}, rating {3}': 'Karte {1}, {0}: {2}, Wertung {3}',
    'Kaikkis': 'Kaikkis', 'Kaikki': 'Kaikki', 'best turn': 'Rekord', 'points': 'Punkte', 'turn': 'Runde', 'turns': 'Runden', 'lost': 'verloren', 'failed': 'Nieten',
    'Common': 'Häufig', 'Rare': 'Selten', 'Epic': 'Episch', 'Legendary': 'Legendär',
    // Winner's cards
    'Winner': 'Gewonnen', 'Win a game': 'Gewinne ein Spiel',
    'One Throw': 'Ein Wurf', 'Set aside all six dice from a single roll': 'Lege alle sechs Würfel aus einem einzigen Wurf heraus',
    'Kaikki Master': 'Kaikki-Profi', '5 or more Kaikkis in one game': '5 oder mehr Kaikkis in einem Spiel',
    'Night Collector': 'Nachtschwärmer', '1,500 or more in a turn with Northern Lights': '1.500 oder mehr in einer Runde mit Nordlicht',
    'Berry Basket': 'Beerenkorb', 'Bank 2,500 or more in one turn': 'Sichere 2.500 oder mehr in einer Runde',
    'Landslide': 'Erdrutschsieg', 'Win by 4,000 or more': 'Gewinne mit 4.000 oder mehr Vorsprung',
    'Collector': 'Sammelfieber', 'A Kaikki on four different kinds of cards': 'Ein Kaikki bei vier verschiedenen Kartenarten',
    'Slow and Steady': 'Schritt für Schritt', 'Win without ever banking more than 1,200': 'Gewinne, ohne je mehr als 1.200 auf einmal zu sichern',
    'Comeback': 'Comeback', 'Win after being 3,000 or more behind': 'Gewinne nach einem Rückstand von 3.000 oder mehr',
    'Flawless': 'Makellos', 'Win without losing a single point in a turn': 'Gewinne, ohne in einer Runde Punkte zu verlieren',
    'Hot Streak': 'Glückssträhne', '3 Kaikkis in one turn': '3 Kaikkis in einer Runde',
    'Big Banker': 'Großbank', 'Bank 3,000 or more in one turn': 'Sichere 3.000 oder mehr in einer Runde',
    'Snowman': 'Schneemann', 'Get Snowed In 5 times and still win': 'Werde 5-mal eingeschneit und gewinne trotzdem',
    'Nick of Time': 'Auf den letzten Drücker', 'Win when someone else needed 300 points or less': 'Gewinne, als jemand anderem nur noch 300 Punkte oder weniger fehlten',
    'Leader of the Pack': 'Leitwolf', 'Never be behind anyone at the end of a turn': 'Liege am Ende einer Runde nie hinter jemandem',
    'Nerves of Steel': 'Nerven aus Stahl', 'Roll your last die with 1,000 or more at risk, and score': 'Wirf den letzten Würfel, wenn 1.000 oder mehr auf dem Spiel stehen, und punkte',
    'Daredevil': 'Draufgänger', 'Risk 2,000 or more on a new card and still bank': 'Riskiere 2.000 oder mehr für eine neue Karte und sichere trotzdem',
    'Hat-Trick': 'Hattrick', 'Set aside three 1s from one roll, three times in a game': 'Lege dreimal in einem Spiel drei Einser aus einem Wurf heraus',
    'Rock Solid': 'Felsenfest', 'Score in 5 turns in a row': 'Hole in 5 Runden hintereinander Punkte',
    'Icebreaker': 'Eisbrecher', 'Win after your first 4 turns brought nothing': 'Gewinne, obwohl deine ersten 4 Runden nichts gebracht haben',
    'Busy Squirrel': 'Fleißiges Eichhörnchen', 'Bank points 10 times in one game': 'Sichere 10-mal Punkte in einem Spiel',
    'On a Roll': 'Es läuft', 'Score 1,000 or more in 3 turns in a row': 'Hole in 3 Runden hintereinander 1.000 oder mehr',
    'Rollercoaster': 'Achterbahn', 'Overtake everyone 4 times in one game': 'Überhole 4-mal in einem Spiel alle anderen',
    'Message in a Bottle': 'Flaschenpost', 'Lose 2,000 or more in one turn and still win': 'Verliere 2.000 oder mehr in einer Runde und gewinne trotzdem',
    'Supernova': 'Supernova', 'Win on your very first turn': 'Gewinne gleich in deiner ersten Runde',
    'Echo Valley': 'Echotal', 'Double 2,000 or more with an Echo card': 'Verdopple 2.000 oder mehr mit einer Echo-Karte',
    'Winter Stock': 'Wintervorrat', 'Bank points 12 times in one game': 'Sichere 12-mal Punkte in einem Spiel',
    'Magician': 'Zauberei', 'Set aside three 1s from one roll, four times in a game': 'Lege viermal in einem Spiel drei Einser aus einem Wurf heraus',
    'Grand Slam': 'Grand Slam', 'Earn 10 or more badges in one game': 'Hole 10 oder mehr Abzeichen in einem Spiel',
    'Iron Will': 'Eiserner Wille', 'Score in 7 turns in a row': 'Hole in 7 Runden hintereinander Punkte',
    'Tug of War': 'Tauziehen', 'Overtake everyone 5 times in one game': 'Überhole 5-mal in einem Spiel alle anderen',
    'Avalanche': 'Lawine', 'Score 1,000 or more in 4 turns in a row': 'Hole in 4 Runden hintereinander 1.000 oder mehr',
    'Kaikki Legend': 'Kaikki-Legende', '7 or more Kaikkis in one game': '7 oder mehr Kaikkis in einem Spiel',
    'Wildfire': 'Lauffeuer', '4 Kaikkis in one turn': '4 Kaikkis in einer Runde',
    'Great Escape': 'Große Flucht', 'Win after being 4,000 or more behind': 'Gewinne nach einem Rückstand von 4.000 oder mehr',
    'Midsummer Legend': 'Mittsommer-Legende', 'Win with two Kaikkis on the only Midsummer card': 'Gewinne mit zwei Kaikkis bei der einzigen Mittsommer-Karte',
    'Trailblazer': 'Pfadfinder', 'Complete two Trail cards': 'Schaffe zwei Wanderweg-Karten',
    'Lightning Win': 'Blitzsieg', 'Win in 5 turns or fewer': 'Gewinne in höchstens 5 Runden',
    'Phoenix': 'Phönix', 'Lose 4,000 points along the way and still win': 'Verliere unterwegs 4.000 Punkte und gewinne trotzdem',
    'Double Trouble': 'Doppelt gemoppelt', 'Complete two Echo cards': 'Schaffe zwei Echo-Karten',
    'Tide Turner': 'Gezeitenwende', 'Take 2,000 or more from the leaders': 'Nimm den Führenden 2.000 oder mehr weg',
    'Treasure Chest': 'Schatztruhe', 'Bank 4,000 or more in one turn': 'Sichere 4.000 oder mehr in einer Runde',
    'Grand Finale': 'Großes Finale', 'Win with 2,500 or more in the last turn': 'Gewinne mit 2.500 oder mehr in der letzten Runde',
    'Lucky Hand': 'Glückliches Händchen', 'Set aside all six dice from a single roll, twice in a game': 'Lege zweimal in einem Spiel alle sechs Würfel aus einem einzigen Wurf heraus',
    'Full House': 'Volles Haus', 'A Kaikki on five different kinds of cards': 'Ein Kaikki bei fünf verschiedenen Kartenarten',
    'Quiet Winner': 'Stiller Sieg', 'Win without a single Kaikki': 'Gewinne ohne ein einziges Kaikki',
    'Untouchable': 'Unantastbar', 'Win without a single failed turn': 'Gewinne ohne eine einzige misslungene Runde',
    'Unstoppable': 'Unaufhaltbar', '5 Kaikkis in one turn': '5 Kaikkis in einer Runde',
    'Photo Finish': 'Fotofinish', 'Win by 100 points or less': 'Gewinne mit höchstens 100 Punkten Vorsprung',
    'Sky High': 'Himmelhoch', 'Finish 2,000 or more above the target': 'Lande 2.000 oder mehr über dem Ziel',
    'Berry Mountain': 'Beerenberg', 'Bank 5,000 or more in one turn': 'Sichere 5.000 oder mehr in einer Runde',
    'Bullseye': 'Volltreffer', 'Finish with exactly the target score': 'Lande genau auf der Zielpunktzahl',
    'Night Owl': 'Nachteule', 'Win between midnight and 4 in the morning': 'Gewinne zwischen Mitternacht und 4 Uhr früh',
    'Long Winter': 'Langer Winter', 'Win after 25 turns or more': 'Gewinne nach 25 Runden oder mehr',
    'Dark Horse': 'Überraschungssieg', 'Go from last place to first in the final turn, with 3 or more players': 'Springe in der letzten Runde vom letzten auf den ersten Platz, bei 3 oder mehr Personen',
    'Black Cat': 'Schwarze Katze', 'Win on a Friday the 13th': 'Gewinne an einem Freitag, dem 13.',
  };
  const KEY = 'kaikki.lang', CODES = ['en', 'de'];
  let code = 'en';
  try {
    const kept = localStorage.getItem(KEY);
    code = CODES.includes(kept) ? kept : /^de\b/i.test(navigator.language) ? 'de' : 'en';
  } catch { /* private mode, or no browser at all */ }

  // {0}, {1} … are filled with the other values
  const T = (text, ...values) => ((code === 'de' && DE[text]) || text).replace(/\{(\d)\}/g, (_, i) => values[i]);
  return {
    DE, T,
    N: (text) => text, // marks a text that is translated later
    code: () => code,
    set(next) {
      if (!CODES.includes(next)) return;
      code = next;
      try { localStorage.setItem(KEY, code); } catch { /* same */ }
    },
    // The same text in every language, for a device that may show another one
    all(make) {
      const mine = code, out = {};
      for (const c of CODES) { code = c; out[c] = make(); }
      code = mine;
      return out;
    },
    number: (n) => n.toLocaleString(code === 'de' ? 'de-DE' : 'en-US'),
    date: (d) => `${d.toLocaleDateString(code === 'de' ? 'de-AT' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`,
  };
});
