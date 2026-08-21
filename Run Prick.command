#!/bin/bash
# Double-click this on a Mac to launch Prick.
cd "$(dirname "$0")"
if [ ! -d node_modules ]; then
  echo "First launch — downloading Electron (this takes 1-3 min, please wait)..."
  npm install || { echo; echo "!! Install failed. Screenshot this and send it."; read -p "Press Enter to close."; exit 1; }
fi
echo "Launching Prick..."
npm start
