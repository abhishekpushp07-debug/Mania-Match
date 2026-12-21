# BollyPop multiplayer playtest

Open the web game and tap **Challenge a friend**. The lobby connects to the same host automatically. Solo-only downloads omit this button. The connected mobile edition opens the configured lobby in a separate browser profile.

## Try two phones on one trusted Wi-Fi network

1. Install [Node.js 24](https://nodejs.org/) on one computer. Unzip the whole folder. No npm install or store account is needed.
2. Open **Start-Windows.cmd** or **Start-Mac.command** in this folder. You can also run `node start.mjs` here on Linux, Windows or macOS. Leave the window open.
3. Connect both phones to the same trusted Wi-Fi as this computer. Open the same printed phone link on each phone in a regular browser. The link ending in `/#friends` opens the challenge panel. If the computer lists several addresses, choose its Wi-Fi address.
4. To play with a friend, share your eight-character code. One person enters it and taps **Add**. Both lists update without approval. Choose **Challenge**. The other player taps **Play** before the 60-second invite expires. A green dot indicates recent lobby activity. To choose a different board, first select a topic and a level from the solo map.
5. For a random race, two players who are not already friends must select **Play a random stranger** at the same time on the same server. Random pairs become friends at match creation. Select the three dots to remove or block a player. Blocked players cannot pair or re-add each other until unblocked. No chat or contact details are shared.

Press **Rematch** on the results screen to request another race. The other player can accept while both are still there. Leaving the result closes that request.

The countdown opens the same puzzle for both players. The first verified clear wins. After 20 seconds the higher score wins. Equal scores draw. Leaving or losing all lives forfeits the round. The online clock continues even during animations and backgrounding. The solo timer pauses for a duel. Reopen Friends on the same server in the same browser to rejoin. Clearing cookies loses access to that profile.

## Server operation

Only use the HTTP test link on a private network. Each device must reach the host on port 3000. Guest Wi-Fi may isolate devices. Press Ctrl+C to stop. Keep the data directory private and persistent. The server uses two SQLite databases for solo results and online matches. Set RESULTS_DB_PATH to an absolute writable file path to move both.

For remote testers place one Node 24 server behind an HTTPS reverse proxy that preserves /api/arena and /api/results, forwards the original protocol and disables caching of API responses. Keep the application at the domain root. A static website alone cannot pair players. From the parent folder a container can run with the following commands.

```sh
docker build -f live/Dockerfile -t bollypop .
docker run --rm -p 127.0.0.1:3000:3000 -v bollypop-data:/game/data bollypop
```

The included server is for playtests. Before a public launch, add deployment-wide request limits, account recovery and deletion, abuse reporting, privacy review, monitoring and capacity tests. It has no bot opponents or prize verification. Keep friend codes private outside your group. Anyone with a code can add its holder. The private session cookie identifies the player. Match inputs and outcomes expire from the database during periodic cleanup after a day. Friend relationships, blocks and public player codes persist.
