# Pop Rally asset library

Open index.html after extracting the entire folder. All links are local. The original AI-generated title and sky are in brand and scenery alongside their packaged WebP files. The game uses the included Fredoka font under the SIL Open Font License in font/OFL.txt.

The characters, baskets, items, interface pieces and effects are rendered with the game's own drawing routines. The transparent 384 px characters have five facial poses. For the 1600 px animation sheets, read four columns by four rows left to right, top to bottom at 24 frames per second. Each frame is 400 px square. Use the sky overlays above the original sky, with the level colour washes defined in style.css.

The WAV files include the original music loop and individual cues rendered with Web Audio. Effects in the running game change pitch with the score and combo. The kit gives one representative sound per cue. For exact dynamic animation, particles and audio use the runtime modules in the source archive. Run python3 export-assets.py from the source directory to render the library again.
