#!/bin/bash
# Launch Prick on Linux. Make executable once (chmod +x "Run Prick.sh") then double-click or run it.
cd "$(dirname "$0")"
if ! command -v npm >/dev/null 2>&1; then
  echo "!! Node.js / npm isn't installed. Install Node 18+ first, then run this again."
  read -p "Press Enter to close."; exit 1
fi
if [ ! -d node_modules ]; then
  echo "First launch — downloading Electron (1-3 min, please wait)..."
  npm install || { echo; echo "!! Install failed. Screenshot this and send it."; read -p "Press Enter to close."; exit 1; }
fi
echo "Launching Prick..."
# --no-sandbox avoids a common Linux dev sandbox error; fine for a local app.
npm start -- --no-sandbox
