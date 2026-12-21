# Local development and historical tests

BollyPop v13 needs no game server. Open the standalone HTML or install the Android playtest APK. In a source checkout, running `npm start` optionally serves the static web files for development. It opens no database and the score and matchmaking routes are unavailable.

The repository retains earlier replay, SQLite, DynamoDB and duel adapters for regression tests. These modules are outside `public/`. They are absent from the HTML and phone builds. The [v12 branch](https://github.com/abhishekpushp07-debug/Mania-Match/tree/bollypop-v12-aws) preserves the earlier online release separately.
