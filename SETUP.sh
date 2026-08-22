#!/bin/bash
# Does the lot, in this folder: installs, generates Prick's voice, then runs him.
# Everything happens where this script lives, so nothing can end up in the wrong place.
cd "$(dirname "$0")" || exit 1
HERE="$(pwd)"
echo "======================================================"
echo " Prick setup"
echo " folder: $HERE"
echo "======================================================"
echo

if ! command -v node >/dev/null 2>&1; then
  echo "!! Node.js isn't installed. Install it, then run this again."
  read -p "Press Enter to close."; exit 1
fi

# --- 1. the API key ---
if [ ! -s openai-key.txt ]; then
  echo "STEP 1 — your OpenAI API key"
  echo "  Get one at https://platform.openai.com/api-keys"
  echo
  read -p "  Paste your key here and press Enter: " KEY
  KEY="$(echo "$KEY" | tr -d '[:space:]')"
  if [ -z "$KEY" ]; then echo "  No key given. Stopping."; read -p "Press Enter."; exit 1; fi
  printf '%s\n' "$KEY" > openai-key.txt
  echo "  Saved to openai-key.txt (this file never leaves your machine)."
else
  echo "STEP 1 — key already saved. Skipping."
fi
echo

# --- 2. Electron ---
if [ ! -d node_modules ]; then
  echo "STEP 2 — downloading Electron (1-3 minutes, please wait)..."
  npm install || { echo; echo "!! Install failed. Screenshot this and send it."; read -p "Press Enter."; exit 1; }
else
  echo "STEP 2 — Electron already installed. Skipping."
fi
echo

# --- 3. the voice ---
DONE=$(find assets/voice -name '*.mp3' 2>/dev/null | wc -l)
echo "STEP 3 — generating his voice ($DONE clips already done)"
echo "  ~2000 clips. Safe to stop and re-run; it always resumes."
echo
node tools/generate-voice.js
echo

MP3=$(find assets/voice -name '*.mp3' 2>/dev/null | wc -l)
echo "======================================================"
if [ "$MP3" -gt 0 ]; then
  echo " Voice ready: $MP3 clips in $HERE/assets/voice"
else
  echo " NO AUDIO WAS MADE. Check the errors above."
  echo " Usually it's billing not enabled on the OpenAI account."
fi
echo "======================================================"
echo
read -p "Press Enter to start Prick..."
npm start -- --no-sandbox
