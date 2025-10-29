#!/bin/bash

echo "🔍 LiveKit Connection Diagnostics"
echo "=================================="
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "❌ .env.local file not found!"
    echo "   Run: cp env.local.example .env.local"
    exit 1
fi

echo "✅ .env.local file exists"
echo ""

# Check environment variables
echo "📋 Environment Variables:"
echo "-------------------------"

if grep -q "LIVEKIT_URL=" .env.local; then
    LIVEKIT_URL=$(grep "LIVEKIT_URL=" .env.local | cut -d '=' -f2)
    if [ -z "$LIVEKIT_URL" ] || [[ "$LIVEKIT_URL" == *"your-"* ]]; then
        echo "❌ LIVEKIT_URL is not set or has placeholder value"
        echo "   Current: $LIVEKIT_URL"
    else
        echo "✅ LIVEKIT_URL is set"
        echo "   URL: $LIVEKIT_URL"
    fi
else
    echo "❌ LIVEKIT_URL not found in .env.local"
fi

if grep -q "LIVEKIT_API_KEY=" .env.local; then
    LIVEKIT_API_KEY=$(grep "LIVEKIT_API_KEY=" .env.local | cut -d '=' -f2)
    if [ -z "$LIVEKIT_API_KEY" ] || [[ "$LIVEKIT_API_KEY" == *"your"* ]]; then
        echo "❌ LIVEKIT_API_KEY is not set or has placeholder value"
    else
        echo "✅ LIVEKIT_API_KEY is set (${#LIVEKIT_API_KEY} characters)"
    fi
else
    echo "❌ LIVEKIT_API_KEY not found in .env.local"
fi

if grep -q "LIVEKIT_API_SECRET=" .env.local; then
    LIVEKIT_API_SECRET=$(grep "LIVEKIT_API_SECRET=" .env.local | cut -d '=' -f2)
    if [ -z "$LIVEKIT_API_SECRET" ] || [[ "$LIVEKIT_API_SECRET" == *"your"* ]]; then
        echo "❌ LIVEKIT_API_SECRET is not set or has placeholder value"
    else
        echo "✅ LIVEKIT_API_SECRET is set (${#LIVEKIT_API_SECRET} characters)"
    fi
else
    echo "❌ LIVEKIT_API_SECRET not found in .env.local"
fi

if grep -q "DEEPGRAM_API_KEY=" .env.local; then
    DEEPGRAM_API_KEY=$(grep "DEEPGRAM_API_KEY=" .env.local | cut -d '=' -f2)
    if [ -z "$DEEPGRAM_API_KEY" ] || [[ "$DEEPGRAM_API_KEY" == *"your"* ]]; then
        echo "❌ DEEPGRAM_API_KEY is not set or has placeholder value"
    else
        echo "✅ DEEPGRAM_API_KEY is set (${#DEEPGRAM_API_KEY} characters)"
    fi
else
    echo "❌ DEEPGRAM_API_KEY not found in .env.local"
fi

echo ""
echo "🌐 Network Tests:"
echo "-----------------"

# Check if server is running
if curl -s http://localhost:3000/api/health > /dev/null 2>&1; then
    echo "✅ Node.js server is running on port 3000"
    echo "   Response:"
    curl -s http://localhost:3000/api/health | python3 -m json.tool 2>/dev/null || echo "   (Could not parse JSON)"
else
    echo "❌ Node.js server is NOT running on port 3000"
    echo "   Start it with: npm start"
fi

echo ""

# Check LiveKit URL connectivity (if set)
if [ ! -z "$LIVEKIT_URL" ] && [[ "$LIVEKIT_URL" != *"your-"* ]]; then
    echo "Testing LiveKit server connectivity..."
    HOST=$(echo $LIVEKIT_URL | sed 's|wss://||' | sed 's|ws://||' | cut -d '/' -f1)
    
    if ping -c 1 -t 2 $HOST > /dev/null 2>&1; then
        echo "✅ Can reach LiveKit server host: $HOST"
    else
        echo "⚠️  Cannot ping $HOST (this might be normal if ICMP is blocked)"
    fi
    
    # Try to resolve DNS
    if host $HOST > /dev/null 2>&1; then
        echo "✅ DNS resolution works for $HOST"
    else
        echo "❌ Cannot resolve DNS for $HOST"
    fi
fi

echo ""
echo "📊 Summary:"
echo "-----------"

# Count issues
ISSUES=0

if [ ! -f .env.local ]; then
    ((ISSUES++))
fi

if [ -z "$LIVEKIT_URL" ] || [[ "$LIVEKIT_URL" == *"your-"* ]]; then
    ((ISSUES++))
fi

if [ -z "$LIVEKIT_API_KEY" ] || [[ "$LIVEKIT_API_KEY" == *"your"* ]]; then
    ((ISSUES++))
fi

if [ -z "$LIVEKIT_API_SECRET" ] || [[ "$LIVEKIT_API_SECRET" == *"your"* ]]; then
    ((ISSUES++))
fi

if ! curl -s http://localhost:3000/api/health > /dev/null 2>&1; then
    ((ISSUES++))
fi

if [ $ISSUES -eq 0 ]; then
    echo "✅ All checks passed!"
    echo ""
    echo "If you still can't connect, check:"
    echo "1. Browser console (F12) for detailed error messages"
    echo "2. Server terminal for connection logs"
    echo "3. LiveKit Cloud dashboard for project status"
else
    echo "❌ Found $ISSUES issue(s)"
    echo ""
    echo "Common fixes:"
    echo "1. Ensure .env.local has real credentials (not placeholders)"
    echo "2. Start server: npm start"
    echo "3. Get credentials from: https://cloud.livekit.io/"
fi

echo ""

