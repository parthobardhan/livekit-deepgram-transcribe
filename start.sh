#!/bin/bash

# LiveKit Transcribe - Start Script
# This script helps run both the Node.js server and Python agent

echo "🚀 Starting LiveKit Transcribe..."
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "❌ Error: .env.local file not found!"
    echo "Please copy env.local.example to .env.local and add your credentials."
    exit 1
fi

# Check if node_modules exists
if [ ! -d node_modules ]; then
    echo "📦 Installing Node.js dependencies..."
    npm install
fi

echo "✅ Starting services..."
echo ""
echo "Terminal 1: Node.js Server (http://localhost:3000)"
echo "Terminal 2: Python Agent (LiveKit worker)"
echo ""
echo "Note: You'll need to run the Python agent in a separate terminal:"
echo "  python agent.py dev"
echo ""

# Start Node.js server
npm start


