#!/bin/bash
set -e

echo "Building frontend..."
cd frontend
npm install
npm run build
cd ..

echo "Backend is ready for Vercel (no build step needed)"
echo "✓ Build complete!"
