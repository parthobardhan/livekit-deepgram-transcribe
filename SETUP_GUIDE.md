# Complete Setup Guide - LiveKit Transcribe

## ❓ Do I Need a LiveKit Room?

**YES!** The LiveKit room is **required infrastructure** that connects your browser to the Python transcription agent.

### Why You Need It:

```
┌──────────────────┐
│  Your Browser    │  ← You speak into microphone
│  (Client)        │
└────────┬─────────┘
         │ WebRTC Audio
         ↓
┌──────────────────┐
│  LiveKit Room    │  ← Required "meeting room" infrastructure
│  (Cloud Server)  │     Routes audio between clients and agents
└────────┬─────────┘
         │ Audio Stream
         ↓
┌──────────────────┐
│  Python Agent    │  ← Receives audio, sends to Deepgram
│  (Your Computer) │
└────────┬─────────┘
         │ API Call
         ↓
┌──────────────────┐
│  Deepgram API    │  ← Transcribes audio to text
│  (Cloud Service) │
└────────┬─────────┘
         │ Text Response
         ↓
    [Flow back to browser via room]
```

**The room is like Zoom or Google Meet** - it's where your browser and the agent "meet" to exchange audio and transcripts.

## ✅ Your Current Setup

You already have credentials configured:
- ✅ LiveKit URL: `wss://default-z4q381nh.livekit.cloud`
- ✅ LiveKit API Key: Configured
- ✅ LiveKit API Secret: Configured
- ✅ Deepgram API Key: Configured

## 🚀 Step-by-Step Startup

### Terminal 1: Start Node.js Server

```bash
cd /Users/partho.bardhan/Documents/projects/livekit-transcribe
npm start
```

**Expected output:**
```
🚀 LiveKit Transcription Server
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✓ Server running on http://localhost:3000
✓ LiveKit URL: wss://default-z4q381nh.livekit.cloud
✓ Ready to generate access tokens
```

### Terminal 2: Start Python Agent

```bash
cd /Users/partho.bardhan/Documents/projects/livekit-transcribe
python agent.py dev
```

**Expected output:**
```
INFO     ... Starting worker
INFO     ... Worker started
INFO     ... Waiting for job request
```

**⚠️ CRITICAL: The Python agent MUST be running BEFORE you join a room!**

### Browser: Join Room

1. Open: `http://localhost:3000`
2. Enter room name: `my-transcription-room`
3. Enter your name: `YourName`
4. Click "Join Room"
5. Allow microphone access
6. Start speaking!

## 🔍 Troubleshooting Connection Issues

### Test 1: Check Server is Running

```bash
curl http://localhost:3000/api/health
```

**Expected:** `{"status":"ok",...}`

### Test 2: Test Token Generation

```bash
curl -X POST http://localhost:3000/api/token \
  -H "Content-Type: application/json" \
  -d '{"roomName":"test","participantName":"test"}'
```

**Expected:** JSON with `token`, `url`, `roomName`

### Test 3: Check Python Agent

```bash
ps aux | grep "python.*agent.py"
```

**Expected:** Should show running process

### Test 4: Check Browser Console

Open Developer Tools (F12), look for:

**✅ Good:**
```
✅ LiveKit Client SDK loaded successfully
Creating room with URL: wss://default-z4q381nh.livekit.cloud
Connecting to LiveKit room...
Connected! Room state: connected
✅ Successfully connected to room: my-room
```

**❌ Bad:**
```
❌ Error joining room: ...
Room connected but localParticipant is null
```

If you see the bad error, it means:
1. LiveKit server is not reachable
2. Credentials are invalid
3. Network/firewall issue

## 🔧 Common Issues

### Issue 1: "Cannot read properties of null (reading 'localParticipant')"

**Cause:** Room connection failed

**Fix:**
1. Check your LiveKit Cloud account is active: https://cloud.livekit.io/
2. Verify credentials in `.env.local`
3. Check internet connection
4. Try creating a new LiveKit project and updating credentials

### Issue 2: "No transcription appearing"

**Cause:** Python agent not running

**Fix:**
```bash
# Terminal 2
python agent.py dev
```

Watch for:
```
INFO     Agent starting - Job ID: ...
INFO     Participant joined, starting transcription session
INFO     Transcription agent is ready and listening
```

### Issue 3: "registerTextStreamHandler is not a function"

**Cause:** Older LiveKit SDK version

**Fix:** Already handled! The app will automatically use fallback API.

You should see:
```
⚠️ registerTextStreamHandler not available, using DataReceived fallback
```

This is fine - it will still work!

### Issue 4: Python Agent Won't Start

**Check Dependencies:**
```bash
pip list | grep livekit
```

Should show:
- `livekit-agents`
- `livekit-plugins-deepgram`
- `livekit-plugins-silero`

**Reinstall if needed:**
```bash
pip install -e .
```

## 📝 Complete Startup Checklist

- [ ] Node.js server running (`npm start`)
- [ ] Python agent running (`python agent.py dev`)
- [ ] Browser open to `http://localhost:3000`
- [ ] Room name entered
- [ ] Participant name entered
- [ ] "Join Room" clicked
- [ ] Microphone permission granted
- [ ] Console shows "✅ Successfully connected"
- [ ] Agent console shows "Participant joined"
- [ ] Speaking produces transcripts!

## 🎯 Quick Test Flow

**1. Terminal 1:**
```bash
npm start
```

**2. Terminal 2:**
```bash
python agent.py dev
```

**3. Browser (http://localhost:3000):**
- Room: `test-room`
- Name: `TestUser`
- Click "Join Room"
- Say: "Hello, testing transcription"

**4. Check Browser Console:**
Should see:
```
✅ Successfully connected to room: test-room
Transcription stream received from: agent
[FINAL] Segment 1: Hello, testing transcription.
```

**5. Check Agent Terminal:**
Should see:
```
INFO     Participant joined, starting transcription session
INFO     [TRANSCRIBED] Hello, testing transcription.
```

## 💡 Understanding the Flow

1. **Browser joins room** → LiveKit Cloud creates/joins room
2. **Agent detects participant** → Agent joins same room automatically
3. **You speak** → Audio streams to LiveKit Cloud
4. **Agent receives audio** → Sends to Deepgram nova-3
5. **Deepgram transcribes** → Returns text to agent
6. **Agent publishes transcript** → Sent via room to browser
7. **Browser displays** → You see your speech as text!

## 🆘 Still Not Working?

1. **Check LiveKit Cloud Dashboard:**
   - Go to https://cloud.livekit.io/
   - Check if your project is active
   - Verify API keys are correct

2. **Test with LiveKit CLI:**
   ```bash
   # Install LiveKit CLI
   brew install livekit
   
   # Test connection
   lk room create test-room --url wss://default-z4q381nh.livekit.cloud --api-key YOUR_KEY --api-secret YOUR_SECRET
   ```

3. **Check Firewall:**
   - Ensure WebSocket connections (wss://) are allowed
   - Check if corporate firewall blocks LiveKit

4. **Try Different Room Name:**
   Sometimes room names can conflict - try a unique name like `my-room-12345`

## 📞 Next Steps

Once connected:
- ✅ Speak and see real-time transcription
- ✅ Invite others to same room (they'll all be transcribed)
- ✅ Download transcripts
- ✅ Clear and start over

The key thing to remember: **You NEED the room** - it's the infrastructure that makes everything work!


