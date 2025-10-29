# Agent Connection Verification

## Current Status
✅ Agent is running (PID 4494)
✅ `.env.local` exists with valid credentials
✅ Server should be running on port 3000

## IMPORTANT: Background Agents are Invisible!
**ROOM worker agents don't show up in the participants list.** They work in the background and connect invisibly to process audio.

## How to Verify the Agent is Working

### Step 1: Check Agent Terminal Output

Look at the terminal where you ran `python agent.py dev`. You should see:

```
INFO:__main__:Agent starting - Job ID: AJ_xxxxxxxxx
INFO:__main__:Connected to room: your-room-name
INFO:__main__:Participant joined: your-name
INFO:__main__:Transcription agent is ready and listening
```

✅ **If you see these** → Agent connected successfully  
❌ **If you DON'T see these** → Agent isn't being dispatched

### Step 2: Enable Microphone and Speak

When you enable your microphone and speak, you should see:

```
INFO:__main__:🎵 Track subscribed: KIND_AUDIO from your-name
INFO:__main__:🎤 Subscribed to audio track from your-name (track_sid: TR_xxx)
INFO:__main__:🎧 Starting audio processing loop...
INFO:__main__:📝 Starting transcript processing loop...
INFO:__main__:🎵 Processed 100 audio frames
INFO:__main__:🎵 Processed 200 audio frames
```

✅ **If you see these** → Agent is receiving your audio  
❌ **If you DON'T see track subscription** → Microphone not publishing properly

### Step 3: Check for Transcriptions

When you speak clearly, you should see:

```
INFO:__main__:📨 STT event received: final=False, text='hello'
INFO:__main__:📤 Publishing transcript: [INTERIM] segment=segment-0, text='hello'
INFO:__main__:✅ Successfully published transcript

INFO:__main__:📨 STT event received: final=True, text='hello there'
INFO:__main__:📤 Publishing transcript: [FINAL] segment=segment-1, text='hello there'
INFO:__main__:✅ Successfully published transcript
```

✅ **If you see these** → Deepgram is transcribing and agent is publishing  
❌ **If no STT events** → Deepgram API key issue or no clear audio

### Step 4: Check Browser Console

Open Developer Tools (F12) in your browser. When transcriptions are sent, you should see:

```
📨 DataReceived event fired!
  - Participant: agent-xxxx
  - Topic: lk.transcription
✅ Transcription data received from: agent-xxxx
  - Raw message: {"type":"interim_transcript","text":"hello",...}
  - [INTERIM] Segment segment-0: hello
```

✅ **If you see these** → Everything is working!  
❌ **If no DataReceived** → Agent isn't publishing or wrong topic

## Common Issues

### Issue: No "Agent starting" logs
**Problem**: Agent isn't being dispatched to your room  
**Solutions**:
1. Make sure agent is still running (check with `ps aux | grep agent.py`)
2. Restart the agent: `python agent.py dev`
3. The agent starts a job when you create/join a room - try disconnecting and rejoining

### Issue: "Participant joined" appears but no "Track subscribed"
**Problem**: Your microphone isn't publishing audio  
**Solutions**:
1. Check browser permissions for microphone
2. Look for the green volume bar - is it moving when you speak?
3. Try clicking "Unmute" if the mic button shows muted
4. Check browser console for microphone errors

### Issue: "Track subscribed" but no "STT event received"
**Problem**: Deepgram isn't transcribing  
**Solutions**:
1. Verify Deepgram API key in `.env.local`
2. Check Deepgram credits: https://console.deepgram.com
3. Speak louder and more clearly
4. Check agent logs for Deepgram errors

### Issue: "Successfully published" but no "DataReceived" in browser
**Problem**: Data not reaching frontend or topic mismatch  
**Solutions**:
1. Refresh the browser page
2. Check topic in both agent and frontend (should be "lk.transcription")
3. Try a hard refresh (Cmd+Shift+R)

## Quick Test

1. **Open 3 terminals:**

Terminal 1 - Server:
```bash
cd /Users/partho.bardhan/Documents/projects/livekit-transcribe
npm start
```

Terminal 2 - Agent:
```bash
cd /Users/partho.bardhan/Documents/projects/livekit-transcribe
python agent.py dev
```

Terminal 3 - Monitor Agent (optional):
```bash
watch -n 1 'ps aux | grep agent.py | grep -v grep'
```

2. **Open browser to http://localhost:3000**

3. **Join a room** (any name)

4. **Check Terminal 2 for "Participant joined"** ✅

5. **Enable microphone** (click Unmute)

6. **Check Terminal 2 for "Track subscribed"** ✅

7. **Say "Hello, this is a test"**

8. **Check Terminal 2 for "STT event received"** ✅

9. **Check browser console (F12) for "DataReceived"** ✅

10. **Check UI for transcription text** ✅

## Still Not Working?

Share the following and I'll help diagnose:

1. Last 30 lines of agent terminal output (from Terminal 2)
2. Browser console log (everything with 📨 or ❌)
3. Which step in the Quick Test fails

## Kill All Agents (Fresh Start)

If you want to start completely fresh:

```bash
# Kill all running agents
pkill -f "agent.py dev"

# Start fresh
cd /Users/partho.bardhan/Documents/projects/livekit-transcribe
python agent.py dev
```

