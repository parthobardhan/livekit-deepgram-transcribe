# Testing Agent Dispatch

## ✅ Fix Applied

Added `worker_type=agents.WorkerType.ROOM` to both agents. This tells LiveKit to dispatch the agent when participants join rooms.

---

## 🧪 Test Now

### Step 1: Restart Agent

```bash
# Stop any running agent (Ctrl+C)
# Then start fresh:
python3 agent.py dev
```

**Expected output:**
```
INFO livekit.agents - starting worker {"version": "1.2.15", ...}
INFO livekit.agents - registered worker {"id": "AW_...", "worker_type": "ROOM", ...}
```

**✅ Look for `"worker_type": "ROOM"`** - This confirms dispatch is configured!

### Step 2: Join Room from Browser

1. Open http://localhost:3000
2. Enter NEW room name: `dispatch-test-1`
3. Enter your name
4. Click "Join Room"
5. **ALLOW microphone** when prompted

### Step 3: Watch Agent Terminal

**Within 3-5 seconds**, you should see:

```
INFO livekit.agents - received job request {"room": "dispatch-test-1", ...}  ← THIS!
INFO __main__ - Agent starting - Job ID: ...
INFO __main__ - Connected to room: dispatch-test-1
INFO __main__ - Transcription agent is ready and listening
```

**✅ If you see "received job request"** - SUCCESS! Dispatch is working!

### Step 4: Test Transcription

1. Click "Unmute" button in browser
2. Speak clearly: "Testing one two three"
3. Agent logs should show: `INFO __main__ - [FINAL] Testing one two three`
4. Browser should display the transcription

---

## 🐛 If Still No "received job request"

### Check 1: Agent Registration

Look at agent startup logs. Should show:
```
"worker_type": "ROOM"
```

If not, restart agent.

### Check 2: Audio Track Published

In browser console, should show:
```
📤 Local track published: {kind: "audio", source: "microphone", sid: "TR_..."}
```

If not:
- Grant microphone permission
- Try clicking Unmute manually
- Check browser mic is not blocked

### Check 3: LiveKit Cloud Status

1. Go to https://cloud.livekit.io/
2. Check project status (active?)
3. Go to Agents section
4. Verify agent shows as "connected"

### Check 4: Room Created

Server logs should show:
```
✓ Room created: dispatch-test-1 (agent will auto-dispatch on participant join)
```

If not, restart server.

---

## 🎯 Success Criteria

You'll know it works when you see ALL of these:

1. Agent logs: `"worker_type": "ROOM"` at startup
2. Agent logs: `received job request` when you join
3. Agent logs: `[FINAL] your text` when you speak
4. Browser: Shows transcription in UI

---

## 💡 What Changed

**Before:**
```python
WorkerOptions(entrypoint_fnc=entrypoint)
```
- Agent registered but didn't accept any dispatch requests

**After:**
```python
WorkerOptions(
    entrypoint_fnc=entrypoint,
    worker_type=agents.WorkerType.ROOM,  # ← Added this!
)
```
- Agent now accepts dispatch requests for all rooms

This tells LiveKit: "Dispatch this agent to ANY room when participants join"

---

## 🚀 Next Steps After Success

Once you see "received job request":

1. **Test transcription** - Unmute and speak
2. **Verify both modes** - Try `agent_automatic.py` too
3. **Test multiple rooms** - Join different room names
4. **Check transcripts** - Ensure they appear in browser

**The key indicator**: `INFO livekit.agents - received job request`

If you see that, everything else should work! 🎉

