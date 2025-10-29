# Debugging Transcriptions - Why They're Not Showing

## 🔍 Issue: Transcriptions Not Appearing

If you're not seeing transcriptions with `agent_automatic.py`, here's how to debug:

---

## ✅ Understanding How It Works

### Both Modes Need Callbacks!

**Important Discovery**: Both automatic and manual modes need the `on_user_speech_committed()` and `on_user_speech_provisional()` callbacks. Here's why:

```python
# ❌ WITHOUT callbacks - Agent won't process audio
class TranscriptionAgent(Agent):
    def __init__(self):
        super().__init__(instructions="...")
    # No callbacks = No transcription processing!

# ✅ WITH callbacks - Agent actively processes
class TranscriptionAgent(Agent):
    async def on_user_speech_committed(self, message):
        # This triggers transcription processing!
        logger.info(f"[FINAL] {message.text}")
```

### The Real Difference Between Modes

| Aspect | Automatic Mode | Manual Mode |
|--------|----------------|-------------|
| **Callbacks** | Required (for triggering) | Required (for publishing) |
| **Publishing** | AgentSession auto-publishes to text streams | You manually publish to data channel |
| **Frontend** | Uses `registerTextStreamHandler` | Uses `DataReceived` |
| **Control** | Less (automatic attributes) | More (custom JSON format) |

---

## 🐛 Debugging Steps

### Step 1: Check Agent Logs

Run your agent with debug logging:

```bash
python3 agent_automatic.py dev --log-level debug
```

**Look for**:
- ✅ `registered worker` - Agent connected
- ✅ `received job request` - Participant joined
- ✅ `[FINAL]` or `[INTERIM]` - Transcriptions being processed

**If you don't see transcription logs**:
- Microphone not enabled in browser
- Deepgram API key issue
- Not speaking or too quiet

### Step 2: Check Browser Console

Open browser console (F12) and look for:

```javascript
✅ Using registerTextStreamHandler (newer API)
// OR
⚠️ registerTextStreamHandler not available, using DataReceived fallback
```

**Check for errors**:
- Text stream reading errors
- Data parsing errors
- Connection issues

### Step 3: Verify Frontend Compatibility

Your frontend already supports both modes! Check which mode it's using:

```javascript
// In browser console, check:
room.registerTextStreamHandler  // Should exist for automatic mode
```

### Step 4: Test Manual Mode

If automatic mode doesn't work, try manual mode which definitely works:

```bash
python3 agent.py dev
```

This manually publishes to data channel which your frontend fallback supports.

---

## 🔧 Common Issues & Fixes

### Issue 1: No Transcripts Appearing

**Symptoms**: Agent starts, connects, but no transcriptions

**Fix**:
```bash
# 1. Check Deepgram API key
cat .env.local | grep DEEPGRAM_API_KEY

# 2. Verify microphone is unmuted
# Click "Unmute" button in browser

# 3. Check agent logs
python3 agent_automatic.py dev --log-level debug

# 4. Try speaking clearly and loudly
```

### Issue 2: Agent Not Processing Audio

**Symptoms**: Agent connects but callbacks never fire

**Cause**: Without callbacks, AgentSession might not actively listen

**Fix**: Added callbacks to `agent_automatic.py` (already done!)

```python
async def on_user_speech_committed(self, message):
    """This callback triggers transcription processing"""
    logger.info(f"[FINAL] {message.text}")
```

### Issue 3: Frontend Not Receiving

**Symptoms**: Agent logs show transcripts, but frontend doesn't display

**Check**:
1. Browser console for errors
2. Text stream handler registration
3. Data channel topic matches (`lk.transcription`)

**Fix**:
```javascript
// In browser console:
console.log("Text stream handler:", typeof room.registerTextStreamHandler);
// Should be "function"
```

### Issue 4: SDK Version Mismatch

**Symptoms**: `registerTextStreamHandler` not available

**Fix**: Update frontend LiveKit SDK:
```html
<!-- Check your SDK version in index.html -->
<script src="https://unpkg.com/livekit-client/dist/livekit-client.umd.min.js"></script>
```

---

## 📊 Verification Checklist

Run through this to ensure everything works:

### Backend (Agent)
- [ ] Agent starts: `python3 agent_automatic.py dev`
- [ ] Shows: `registered worker`
- [ ] Participant joins, shows: `received job request`
- [ ] Speaking triggers: `[FINAL]` logs

### Frontend (Browser)
- [ ] Room connects successfully
- [ ] Console shows: `registerTextStreamHandler` or `DataReceived fallback`
- [ ] Microphone unmuted (button shows "Mute")
- [ ] Audio level bar moves when speaking

### Transcriptions
- [ ] Interim transcripts appear (faded)
- [ ] Final transcripts appear (bold)
- [ ] Transcripts have participant name
- [ ] Segment IDs are unique

---

## 💡 Recommended Configuration

Based on testing, here's what works best:

### For Simplicity: Use Manual Mode (Current Default)

```bash
python3 agent.py dev
```

**Why?**
- ✅ More reliable (direct data channel)
- ✅ Full control over message format
- ✅ Better logging and debugging
- ✅ Frontend has solid fallback support

### For LiveKit Best Practices: Use Automatic Mode

```bash
python3 agent_automatic.py dev
```

**Why?**
- ✅ Follows official patterns
- ✅ Uses modern text streams API
- ✅ Automatic segment IDs and attributes
- ✅ Future-proof

---

## 🎯 Quick Test

### Test Automatic Mode

```bash
# Terminal 1
npm start

# Terminal 2  
python3 agent_automatic.py dev --log-level info

# Browser
# 1. Join room
# 2. Unmute mic
# 3. Say: "Hello, this is a test"
# 4. Check agent logs for: [FINAL] Hello, this is a test
# 5. Check browser for transcription appearing
```

### Expected Output

**Agent logs:**
```
INFO livekit.agents - registered worker
INFO livekit.agents - received job request
INFO __main__ - [FINAL] Hello, this is a test
```

**Browser console:**
```
✅ Using registerTextStreamHandler (newer API)
New transcription from User: Hello, this is a test
```

**Browser UI:**
```
[User] Hello, this is a test
```

---

## 🔬 Advanced Debugging

### Enable Full Debug Logging

```bash
# See everything
python3 agent_automatic.py dev --log-level debug
```

### Check Text Stream Attributes

In browser console:
```javascript
// Add this to see raw text stream data
room.registerTextStreamHandler('lk.transcription', async (reader, participantInfo) => {
    console.log('Stream info:', reader.info);
    console.log('Attributes:', reader.info.attributes);
    const text = await reader.readAll();
    console.log('Text:', text);
});
```

### Check Data Channel Messages

```javascript
room.on(LivekitClient.RoomEvent.DataReceived, (payload, participant, kind, topic) => {
    console.log('Data received:', {
        topic,
        data: new TextDecoder().decode(payload),
        participant: participant?.identity
    });
});
```

---

## 📚 References

- [LiveKit Text & Transcriptions](https://docs.livekit.io/agents/build/text/)
- [LiveKit Text Streams](https://docs.livekit.io/home/client/data/text-streams/)
- [Deepgram Plugin](https://docs.livekit.io/agents/models/stt/plugins/deepgram/)

---

## ✅ Solution Summary

**Updated `agent_automatic.py`** with callbacks that trigger transcription processing. The callbacks are required for both modes - the difference is that:

- **Automatic mode**: Callbacks just log, AgentSession publishes to text streams
- **Manual mode**: Callbacks manually publish to data channel

Both work with your frontend's dual support (text streams + data channel fallback).

**Recommended**: Start with `agent.py` (manual mode) for most reliable results, then try `agent_automatic.py` once that's working to compare.

