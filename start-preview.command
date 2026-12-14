#!/bin/bash
cd "$(dirname "$0")"
PORT="${PORT:-4173}"
echo "Starting local preview at http://127.0.0.1:${PORT}/preview.html ..."
(sleep 1 && open "http://127.0.0.1:${PORT}/preview.html") &
node serve.mjs
