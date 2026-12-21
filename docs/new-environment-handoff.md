**Paused on the owner’s instruction.** The source is saved in private Pages. The previous Cloud computer reported Running and Connected but its shell remained unavailable after a session-limit error. No local checkout, Android build or deployment was verified.

# Recover the playable build

Run `pwd` and `ls -la /workspace`. Verify that a small file can be written and read in a fresh project folder. Check existing Git state and AGENTS.md. Preserve any work already present.

Read the [private game build](https://chatgpt.com/space/page_6d21dc24e98881918f2191e8a6aa3e3b) with the Pages connector. Use `read_page_reference` on its game embed. Save the returned text unchanged to `playtest/fragment.html`. The receipt below identifies the tested source.

```text
Page  page_6d21dc24e98881918f2191e8a6aa3e3b
Reference  visualize:fde1_bGliZmlsZV9GNWtLbTUyRUFwcTRpWUVLbGRhaUlB_FileDrive_7548a96da7848191adae9365fec9fa13
UTF-8 bytes  92525
SHA-256  a54c2856682201b65d60687104fe3c603cc585fc478003ab7fba46d04f19413d
```

Wrap a copy of that fragment in a complete HTML document with UTF-8 and a device-width viewport. Serve it privately. Test loading, touch, drag, keyboard, hints, move limits, blasts, relief, restart, all modes and saved progress at phone widths. Capture screenshots before making changes.

# Recover the editable project

Read the linked Pages and extract literal code between fences, preserving newlines. Use an ESM root package and Node 22. Keep the playtest separate from the original reference kit.

1. [Engine v2 and tests](https://chatgpt.com/space/page_5587c0bc68ac8191a350bfa285748563) — Put the first JavaScript block in `core/engine.js` and append `export { Engine };`. Import Engine into the second block and run `runEngineTests(Engine, 10000)`. Use v2 because the first version sometimes cleared too few cards.

2. [Level packs and tests](https://chatgpt.com/space/page_5ed764dae4748191bc2bbcacb4fc1bf5) — Put the first JavaScript block in `content/packs.js` and append `export { Packs };`. Run the second block with both Packs and Engine in scope and capture its returned metrics.

3. [Client template](https://chatgpt.com/space/page_8d1f02b1d7e881918f574bcc520d4c44) — Extract the HTML block. Replace the single `/*MODULES*/` marker using a callback returning the original first engine block, a newline and the original first packs block, without the ESM export lines. Compare to the saved fragment.

4. [AWS backend and tests](https://chatgpt.com/space/page_7ac5ea6b3d188191ae5a7ff94feecc71) — Restore the seven blocks at the exact paths in their headings. Run `node cloud/service.test.mjs`. The adapters use AWS SDK v3 for DynamoDB, the DynamoDB document client and S3. Validate SAM, permissions and budget controls before provisioning.

5. [Foundation and proof](https://chatgpt.com/space/page_eb7b314429788191be3905114126784f) — Restore the Markdown files under their headings. Export the Pockets tab of the [live tracker](https://docs.google.com/spreadsheets/d/1oqlmIzISQ9cHy5iNvxzgW_TEZSKcrZDHkYhx2rx2_uo/edit) as `docs/tracker.csv`. Keep its evidence links and dates.

# Reconcile with the original plan

[Build Book PDF](https://drive.google.com/file/d/1RXeLzyOIsUmqJHlN8xWZmQoanDGrjWFS/view?usp=drivesdk) · [Game Kit ZIP](https://drive.google.com/file/d/1TH1bvKzKe0XA08avlXIdmJm8I3MxvsfY/view?usp=drivesdk)

Read the guide pages and inspect the archive in an isolated reference directory. The old session retrieved the book text but could not unpack the ZIP or open the separately attached Code-and-Blast-Guide.pdf. Use the original attachment if available. Continue other work if it is missing. Compare the kit’s rules, drawing code and original levels with the saved playtest. Preserve both versions.

Keep the 5×5 board and five lives. A surviving mistake removes the smaller of eight and the number of remaining cards, prioritizing touched cards and their groups. Relief awards no points and costs no extra move. It can reach the deck. If only one more card must be removed and a pair would strand a card, v2 leaves a tappable bonus star. Three stars require all five lives.

# Evidence at pause

V8 passed 2,772,700 assertions in 10,000 simulations. The solver and bounded replay cleared all 3,000 alternate draft levels. Three intentional mistakes per board produced 9,000 eight-card clears and all 3,000 recovered games won. Ten backend tests passed with in-memory substitutes. Client interactions used a simulated DOM. The saved embed matched the source byte for byte.

Pending checks include the original 23,084 matches, factual and legal review, real browser rendering, physical phone performance, strict TypeScript integration, signed Android packaging, identity, client sync, AWS deployment and measured load. One million concurrent players is a design target. No live capacity result exists.

# Continue only on resume

The tracker has 3,750 unique IDs. At pause, 10 pockets had dated proof and 1,990 remained to the first milestone. Reconcile each implemented feature with its actual checks. A generated level or test assertion does not count as a pocket.

On resume, activate the persistent goal in the new environment. Assign the crucial 25% of coding work to GPT-6.3 Astra and 75% to GPT-6.2 SOL by work package. Keep independent changes isolated. Skip blocked pockets and record why. The old hourly check is paused. Keep a single hourly check attached to the new workspace and tracker.
