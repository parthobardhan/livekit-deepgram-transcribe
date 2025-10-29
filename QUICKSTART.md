# Quick Start Guide

Get up and running with LiveKit Transcribe in 5 minutes!

## Step 1: Install Dependencies

```bash
# Install Node.js packages
npm install

# Install Python packages
pip install -e .
# Or with uv (faster)
uv pip install -e .
```

## Step 2: Configure Environment

```bash
# Copy example environment file
cp env.local.example .env.local
```

Edit `.env.local` with your credentials:
```bash
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_api_key
LIVEKIT_API_SECRET=your_api_secret
DEEPGRAM_API_KEY=your_deepgram_api_key
```

### Get LiveKit Credentials
1. Go to https://cloud.livekit.io/
2. Sign up and create a project
3. Copy URL, API Key, and Secret

### Get Deepgram API Key
1. Go to https://console.deepgram.com/
2. Sign up and create an API key
3. Copy the key

## Step 3: Start the Services

**Terminal 1 - Node.js Server:**
```bash
npm start
```

**Terminal 2 - Python Agent:**
```bash
python agent.py dev
```

## Step 4: Use the App

1. Open http://localhost:3000
2. Enter room name: `my-room`
3. Enter your name
4. Click "Join Room"
5. Allow microphone access
6. Start speaking - see live transcription!

## That's it! 🎉

### Invite Others
Share the same room name with others to transcribe multiple speakers.

### Tips
- Click "Unmute" to start speaking
- Use "Clear" to reset transcriptions
- Use "Download" to save transcripts

### Troubleshooting

**Agent not connecting?**
- Make sure both server and agent are running
- Check that `.env.local` has correct credentials

**No transcription?**
- Verify microphone permissions
- Check browser console for errors
- Look at agent logs for Deepgram issues

**Need help?** Check `README.md` for detailed documentation.


