# Testing Workflow - End-to-End Transcription

## 🎯 Complete Testing Guide

This guide walks you through testing both transcription modes end-to-end.

---

## ✅ Pre-Flight Checklist

Before testing, ensure:

- [ ] `.env.local` exists with all credentials
- [ ] `DEEPGRAM_API_KEY` is valid and has nova-3 access
- [ ] `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` are correct
- [ ] Node.js dependencies installed: `npm install`
- [ ] Python dependencies installed: `pip install -e .`

---

## 🧪 Test 1: Manual Mode (agent.py) - RECOMMENDED

This mode manually publishes to data channel and is more reliable.

### Step 1: Start Node.js Server

```bash
# Terminal 1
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

### Step 2: Start Agent (Manual Mode)

```bash
# Terminal 2
cd /Users/partho.bardhan/Documents/projects/livekit-transcribe
python3 agent.py dev
```

**Expected output:**
```
INFO livekit.agents - starting worker {"version": "1.2.15", ...}
INFO livekit.agents - registered worker {"id": "AW_...", "url": "wss://...", ...}
```

✅ If you see "registered worker", the agent is ready!

### Step 3: Join Room from Browser

1. **Open browser**: http://localhost:3000
2. **Enter room name**: `test-transcription`
3. **Enter your name**: `TestUser`
4. **Click "Join Room"**
5. **Allow microphone** when prompted

**Check agent logs - should now show:**
```
INFO livekit.agents - received job request {"room": "test-transcription", ...}
INFO __main__ - Agent starting - Job ID: ...
INFO __main__ - Connected to room: test-transcription
INFO __main__ - Transcription agent is ready and listening
```

✅ If you see these logs, the agent was dispatched successfully!

### Step 4: Test Transcription

1. **Click "Unmute"** button in browser
2. **Speak clearly**: "Hello, this is a test of the transcription system"
3. **Watch for**:
   - Agent logs: `INFO __main__ - [FINAL] Hello, this is a test of the transcription system`
   - Browser: Transcription appears in the UI

**Browser console should show:**
```
⚠️ registerTextStreamHandler not available, using DataReceived fallback
Transcript received: {"type":"transcript","text":"Hello...","is_final":true,"segment_id":"segment-1"}
```

✅ **SUCCESS**: If transcriptions appear in both agent logs and browser UI!

---

## 🧪 Test 2: Automatic Mode (agent_automatic.py)

This mode uses LiveKit's automatic transcription forwarding to text streams.

### Step 1: Stop Manual Mode Agent

```bash
# In Terminal 2, press Ctrl+C to stop agent.py
```

### Step 2: Start Agent (Automatic Mode)

```bash
# Terminal 2
python3 agent_automatic.py dev
```

**Expected output:**
```
INFO livekit.agents - starting worker
INFO livekit.agents - registered worker
```

### Step 3: Test Same Way

1. **Refresh browser** (or join a new room)
2. **Unmute and speak**
3. **Check agent logs**:

```
INFO livekit.agents - received job request
INFO __main__ - Agent starting - Job ID: ...
INFO __main__ - Connected to room: test-transcription
INFO __main__ - Transcription agent is ready - automatic forwarding enabled
INFO __main__ - [FINAL] Segment 1: Hello, this is a test
```

**Browser console should show:**
```
✅ Using registerTextStreamHandler (newer API)
New transcription from transcription-agent: Hello, this is a test
```

✅ **SUCCESS**: If transcriptions appear via text streams!

---

## 🐛 Troubleshooting

### Issue: Agent never shows "received job request"

**This is the main problem!** It means the agent isn't being dispatched.

**Causes:**
1. Room not created properly
2. Agent dispatch not configured
3. LiveKit Cloud configuration issue

**Solutions:**

#### Solution A: Restart Everything
```bash
# Stop agent (Ctrl+C in Terminal 2)
# Stop server (Ctrl+C in Terminal 1)

# Restart server
npm start

# Restart agent
python3 agent.py dev  # or agent_automatic.py dev

# Create NEW room name in browser (not previously used)
```

#### Solution B: Check LiveKit Cloud Dashboard
1. Go to https://cloud.livekit.io/
2. Navigate to your project
3. Go to "Agents" section
4. Verify agent appears as "connected"
5. Try manual dispatch from dashboard

#### Solution C: Verify Server Creates Room
```bash
# Check server logs when you click "Join Room"
# Should show: "✓ Room created: test-transcription (agent will auto-dispatch on participant join)"
```

### Issue: Agent receives job but no transcriptions

**Check:**

1. **Microphone unmuted?**
   - Click "Unmute" button (should show "Mute" when unmuted)
   - Check audio level bar moves when speaking

2. **Deepgram API key valid?**
   ```bash
   cat .env.local | grep DEEPGRAM_API_KEY
   # Should show a real API key, not placeholder
   ```

3. **Speaking loud enough?**
   - Speak clearly and loudly
   - Check audio visualization bar

4. **Check agent debug logs:**
   ```bash
   python3 agent.py dev --log-level debug
   ```

### Issue: Transcriptions in logs but not browser

**Check browser console** (F12):
- Look for JavaScript errors
- Check for "DataReceived" or "registerTextStreamHandler" logs
- Verify topic is "lk.transcription"

**Fix**: Refresh browser and rejoin room

---

## 📊 Expected Workflow (When Working)

```
1. Server starts → Creates token endpoint
2. Agent starts → Registers with LiveKit Cloud
3. User joins room → Server creates room
4. LiveKit dispatches agent → Agent receives job request
5. Agent starts session → Subscribes to audio
6. User speaks → Audio sent to agent
7. Agent processes → Deepgram transcribes
8. Agent publishes → Browser receives
9. Browser displays → User sees transcription
```

---

## 🎯 Success Criteria

### Minimal Success (What Must Work)

- [x] Server starts without errors
- [x] Agent registers successfully
- [ ] **Agent receives job request when user joins** ← KEY!
- [ ] Agent logs show [FINAL] transcripts
- [ ] Browser displays transcriptions

### Full Success (Everything Working)

- [ ] Both manual and automatic modes work
- [ ] Interim transcripts appear (faded text)
- [ ] Final transcripts appear (bold text)
- [ ] Multiple participants work
- [ ] Export/download works
- [ ] Audio visualization works

---

## 💡 Quick Test Command Sequence

```bash
# Terminal 1
npm start

# Terminal 2  
python3 agent.py dev

# Browser
# 1. Open http://localhost:3000
# 2. Room: test-$(date +%s)  # Unique room name
# 3. Name: TestUser
# 4. Join → Unmute → Speak
# 5. Check agent logs for [FINAL]
# 6. Check browser for transcription
```

---

## 📝 Test Results Template

Use this to document your test results:

```
Date: ___________
Mode: [ ] Manual  [ ] Automatic

✓/✗ Server started
✓/✗ Agent registered  
✓/✗ Agent received job request ← MOST IMPORTANT
✓/✗ Transcriptions in agent logs
✓/✗ Transcriptions in browser
✓/✗ Interim transcripts work
✓/✗ Final transcripts work

Issues encountered:
_______________________

Notes:
_______________________
```

---

## 🔍 Advanced Debugging

### Enable Full Debug Logging

```bash
python3 agent.py dev --log-level debug 2>&1 | tee agent-debug.log
```

### Check Room State

```bash
# If you have lk CLI installed
lk room list
lk room info test-transcription
```

### Monitor Network Traffic

Browser DevTools → Network tab → Filter by "WS" (WebSocket)
- Should see connection to LiveKit
- Should see data messages

---

## ✅ Next Steps After Testing

Once transcriptions work:

1. **Document which mode works best for you**
2. **Update START_HERE.md with your findings**
3. **Test with multiple participants**
4. **Try different room names**
5. **Test export functionality**

---

**Remember**: The key indicator is "received job request" in agent logs. If you don't see that, the agent isn't being dispatched, which is a configuration issue, not a code issue.

