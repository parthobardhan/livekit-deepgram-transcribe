#!/bin/bash
# Upgrade script for LiveKit Transcribe to AgentSession (v0.2.0)

set -e

echo "🚀 LiveKit Transcribe - AgentSession Upgrade"
echo "=============================================="
echo ""

# Check if we're in the right directory
if [ ! -f "agent.py" ]; then
    echo "❌ Error: agent.py not found. Please run this script from the livekit-transcribe directory."
    exit 1
fi

echo "📦 Step 1: Updating Python dependencies..."
echo ""

# Check if uv is available
if command -v uv &> /dev/null; then
    echo "Using uv for package management..."
    uv pip install -e . --upgrade
else
    echo "Using pip for package management..."
    pip install -e . --upgrade
fi

echo ""
echo "✅ Dependencies updated"
echo ""

# Check if .env.local exists
if [ ! -f ".env.local" ]; then
    echo "⚠️  Warning: .env.local not found"
    if [ -f "env.local.example" ]; then
        echo "📝 Creating .env.local from example..."
        cp env.local.example .env.local
        echo "✅ Created .env.local - Please edit it with your credentials"
    else
        echo "❌ env.local.example not found. Please create .env.local manually."
    fi
else
    echo "✅ .env.local already exists"
fi

echo ""
echo "🔍 Step 2: Verifying installation..."
echo ""

# Run verification script if it exists
if [ -f "verify-agentsession.py" ]; then
    python verify-agentsession.py
else
    echo "⚠️  Verification script not found, skipping verification"
fi

echo ""
echo "=============================================="
echo "🎉 Upgrade complete!"
echo "=============================================="
echo ""
echo "📖 Documentation:"
echo "  - MIGRATION_TO_AGENTSESSION.md - Migration details"
echo "  - AGENTSESSION_UPGRADE_SUMMARY.md - Complete summary"
echo "  - README.md - Updated with new architecture"
echo ""
echo "🚀 To start the application:"
echo "  1. Terminal 1: npm start"
echo "  2. Terminal 2: python agent.py dev"
echo "  3. Browser: http://localhost:3000"
echo ""
echo "💡 Test transcription by:"
echo "  - Joining a room"
echo "  - Speaking into your microphone"
echo "  - Verifying transcripts appear in real-time"
echo ""

