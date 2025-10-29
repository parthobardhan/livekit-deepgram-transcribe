# Transcription Debugging Guide

I've added comprehensive logging to help diagnose why transcriptions aren't working. Here's what to check:

## Step 1: Check Agent Logs

Start the agent and look for these key messages:

### Agent Connection
```
INFO:__main__:Agent starting - Job ID: <job_id>
INFO:__main__:Connected to room: <room_name>
INFO:__main__:Participant joined: <participant_identity>
INFO:__main__:Transcription agent is ready and listening
```

### Track Subscription (Critical!)
When you enable your microphone in the frontend, you should see:
```
INFO:__main__:🎵 Track subscribed: KIND_AUDIO from <your_name>
INFO:__main__:🎤 Subscribed to audio track from <your_name> (track_sid: <track_id>)
INFO:__main__:🎧 Starting audio processing loop...
INFO:__main__:📝 Starting transcript processing loop...
```

**If you DON'T see these messages, the agent is not receiving your audio!**

### Audio Processing
Every 100 frames, you should see:
```
INFO:__main__:🎵 Processed 100 audio frames
INFO:__main__:🎵 Processed 200 audio frames
...
```

**If you DON'T see these, your microphone audio is not reaching the agent.**

### STT Events
When Deepgram transcribes your speech:
```
INFO:__main__:📨 STT event received: final=False, text='hello there'
INFO:__main__:📤 Publishing transcript: [INTERIM] segment=segment-0, text='hello there'
INFO:__main__:✅ Successfully published transcript

INFO:__main__:📨 STT event received: final=True, text='hello there how are you'
INFO:__main__:📤 Publishing transcript: [FINAL] segment=segment-1, text='hello there how are you'
INFO:__main__:✅ Successfully published transcript
```

**If you DON'T see STT events, Deepgram is not transcribing.**

## Step 2: Check Frontend Logs (Browser Console)

Open your browser's Developer Tools (F12) and check the Console tab.

### Connection
```
Creating room with URL: wss://...
Connecting to LiveKit room...
Connected! Room state: connected
Local participant: <your_name>
✅ Successfully connected to room: <room_name>
```

### API Detection
You should see one of these:
```
✅ Using registerTextStreamHandler (newer API)
```
OR
```
⚠️ registerTextStreamHandler not available, using DataReceived fallback
```

### Participants
When the agent joins:
```
Participant connected: <agent_identity>
👥 Participants in room: 1
  - <agent_identity> (sid: <agent_sid>)
```

**If you DON'T see the agent joining, it's not connecting to the room!**

### Track Subscription
When the agent subscribes to your audio:
```
Track subscribed: audio from <agent_identity>
```

### Data Reception (Critical!)
When transcriptions are sent, you should see:
```
📨 DataReceived event fired!
  - Participant: <agent_identity>
  - Kind: <kind>
  - Topic: lk.transcription
  - Payload length: 123
✅ Transcription data received from: <agent_identity>
  - Raw message: {"type":"interim_transcript","text":"hello","is_final":false,...}
  - [INTERIM] Segment segment-0: hello
```

**If you DON'T see DataReceived events at all, data is not being sent or received!**

## Common Issues and Solutions

### Issue 1: Agent not seeing any participants
**Symptom**: Agent logs show "Participant joined" but never "Track subscribed"
**Solution**: 
- Make sure you're enabling your microphone in the frontend
- Check browser permissions for microphone access

### Issue 2: Agent not receiving audio frames
**Symptom**: "Track subscribed" appears but no "Processed X audio frames"
**Solution**:
- Check if your microphone is muted
- Verify microphone is producing audio (check volume bar in UI)
- Try speaking louder or closer to the microphone

### Issue 3: No STT events
**Symptom**: Audio frames are being processed but no "STT event received"
**Solution**:
- Check your Deepgram API key in `.env.local`
- Verify you have Deepgram credits
- Check agent error logs for Deepgram authentication errors

### Issue 4: STT working but frontend not receiving
**Symptom**: Agent logs show "Successfully published transcript" but frontend shows nothing
**Solution**:
- Check frontend console for "DataReceived event fired!"
- If DataReceived is not firing, there may be a LiveKit SDK version issue
- Verify the topic matches: "lk.transcription" on both sides

### Issue 5: DataReceived firing but wrong topic
**Symptom**: Frontend shows "Ignoring data with topic: X"
**Solution**:
- The topic should be "lk.transcription"
- If it's different, there's a version mismatch between agent and frontend

### Issue 6: Agent not joining room at all
**Symptom**: No agent appears in participants list
**Solution**:
- Make sure the agent is running
- Check agent logs for connection errors
- Verify LiveKit credentials in `.env.local` match server `.env`
- Ensure agent is connecting to the same LiveKit server as the frontend

## Test Checklist

Run through this checklist:

- [ ] Agent starts without errors
- [ ] Agent shows "Connected to room"
- [ ] Agent shows "Participant joined" when you join
- [ ] Frontend shows agent in participants list
- [ ] Agent shows "Track subscribed: KIND_AUDIO" when you enable mic
- [ ] Agent shows "Processed X audio frames" while you speak
- [ ] Agent shows "STT event received" when you speak
- [ ] Agent shows "Successfully published transcript"
- [ ] Frontend shows "DataReceived event fired!"
- [ ] Frontend shows "Transcription data received"
- [ ] Transcript appears in the UI

## Quick Test Command

Run the agent with verbose logging:
```bash
cd /Users/partho.bardhan/Documents/projects/livekit-transcribe
python agent.py dev
```

Then in another terminal, tail the logs:
```bash
tail -f agent.log  # if logging to file
```

## Still Not Working?

If you've gone through all the steps and it's still not working, paste:
1. The last 50 lines of agent logs
2. All frontend console logs
3. Which checkboxes above are passing/failing

This will help identify exactly where the issue is!

