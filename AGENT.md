# Pop Rally V5 handoff

Use the pop-rally-v5 branch of abhishekpushp07-debug/Mania-Match. Work in Pop-Rally. Read README.md and QUALITY-80.md before making changes. Preserve the 100-level Rush and Merge campaigns, five lives, four-second shield and instant shield consumption. Keep both unlock tracks independent and keep local saves compatible with V2–V5. Keep offline play and the existing art and music.

Run npm ci, npm run build, npm test and npm run browser. For the media pack run python3 export-assets.py and python3 verify-assets.py. Check the game on a physical Android phone, especially touch latency, basket tracking after blasts, sound sync, and crowded Merge boards. Build instructions for Android are in Pop-Rally/README.md. The private signing material is intentionally excluded from the public repository. Do not commit credentials or keys. Report measured results and any remaining device limitations separately.
