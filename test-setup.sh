#!/bin/bash

# LiveKit Transcribe - Setup Test Script
# This script checks if everything is configured correctly

echo "🔍 Testing LiveKit Transcribe Setup"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "❌ .env.local not found!"
    echo "   Copy env.local.example to .env.local and add your credentials"
    exit 1
else
    echo "✅ .env.local exists"
fi

# Check if required env vars are set
source .env.local

if [ -z "$LIVEKIT_URL" ]; then
    echo "❌ LIVEKIT_URL not set in .env.local"
    exit 1
else
    echo "✅ LIVEKIT_URL: $LIVEKIT_URL"
fi

if [ -z "$LIVEKIT_API_KEY" ]; then
    echo "❌ LIVEKIT_API_KEY not set in .env.local"
    exit 1
else
    echo "✅ LIVEKIT_API_KEY: ${LIVEKIT_API_KEY:0:10}..."
fi

if [ -z "$LIVEKIT_API_SECRET" ]; then
    echo "❌ LIVEKIT_API_SECRET not set in .env.local"
    exit 1
else
    echo "✅ LIVEKIT_API_SECRET: ${LIVEKIT_API_SECRET:0:10}..."
fi

if [ -z "$DEEPGRAM_API_KEY" ]; then
    echo "❌ DEEPGRAM_API_KEY not set in .env.local"
    exit 1
else
    echo "✅ DEEPGRAM_API_KEY: ${DEEPGRAM_API_KEY:0:10}..."
fi

echo ""

# Check if node_modules exists
if [ ! -d node_modules ]; then
    echo "⚠️  node_modules not found"
    echo "   Run: npm install"
else
    echo "✅ node_modules installed"
fi

# Check if Python dependencies are installed
if ! python -c "import livekit" 2>/dev/null; then
    echo "⚠️  livekit-agents not installed"
    echo "   Run: pip install -e ."
else
    echo "✅ Python dependencies installed"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🎯 Next Steps:"
echo ""
echo "1. Terminal 1: npm start"
echo "2. Terminal 2: python agent.py dev"
echo "3. Browser: http://localhost:3000"
echo ""
echo "For detailed help, see: SETUP_GUIDE.md"


