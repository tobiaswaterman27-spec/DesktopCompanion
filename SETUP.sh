#!/bin/bash
# Installs what Prick needs and starts him. Everything happens in this folder.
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

# --- 1. Electron ---
if [ ! -d node_modules ]; then
  echo "Downloading Electron (1-3 minutes, please wait)..."
  npm install || { echo; echo "!! Install failed. Screenshot this and send it."; read -p "Press Enter."; exit 1; }
else
  echo "Electron already installed."
fi
echo

read -p "Press Enter to start Prick..."
npm start -- --no-sandbox
