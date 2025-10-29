# LiveKit Transcription Implementation Guide

This document explains how this application uses LiveKit's built-in transcription forwarding feature.

## Overview

Instead of manually sending transcription data, this application leverages **[LiveKit's automatic transcription forwarding](https://docs.livekit.io/agents/build/text/#transcriptions)** feature. When you use `AgentSession` with STT configured, transcriptions are automatically published to the frontend.

## Key Differences from Manual Implementation

### ❌ Manual Approach (Old Way)
```python
# Manual STT stream handling
stt_stream = stt.stream()
async for event in stt_stream:
    # Manually publish data messages
    await room.local_participant.publish_data(
        payload=f"FINAL:{participant}:{text}".encode()
    )
```

### ✅ LiveKit Built-in (Current Implementation)
```python
# AgentSession automatically handles transcription forwarding
session = AgentSession(
    stt=deepgram.STT(model="nova-3", interim_results=True),
    vad=silero.VAD.load(),
)
await session.start(room=ctx.room)
# That's it! Transcriptions are automatically published
```

## How It Works

### Backend (Python Agent)

**File:** `agent.py`

```python
from livekit.agents import AgentSession, RoomInputOptions

session = AgentSession(
    stt=deepgram.STT(
        model="nova-3",
        interim_results=True,  # Enable interim transcripts
    ),
    vad=silero.VAD.load(),
)

await session.start(
    room=ctx.room,
    room_input_options=RoomInputOptions(
        audio_enabled=True,   # Listen to audio
        text_enabled=False,   # Transcription-only mode
    ),
)
```

**What AgentSession Does Automatically:**
1. ✅ Subscribes to all participant audio tracks
2. ✅ Processes audio through the STT pipeline
3. ✅ Publishes transcriptions to `lk.transcription` topic
4. ✅ Adds proper attributes:
   - `lk.transcribed_track_id` - Which audio track is being transcribed
   - `lk.transcription_final` - `"true"` for final, `"false"` for interim
   - `lk.segment_id` - Unique ID for each speech segment
5. ✅ Handles speech segmentation automatically
6. ✅ Manages interim → final transcript transitions

### Frontend (JavaScript Client)

**File:** `public/app.js`

```javascript
// Register handler for LiveKit transcription text streams
room.registerTextStreamHandler('lk.transcription', async (reader, participantInfo) => {
    const message = await reader.readAll();
    
    // Check attributes
    const isFinal = reader.info.attributes['lk.transcription_final'] === 'true';
    const segmentId = reader.info.attributes['lk.segment_id'];
    const trackId = reader.info.attributes['lk.transcribed_track_id'];
    
    // Display accordingly
    if (isFinal) {
        addFinalTranscript(participantInfo.identity, message, segmentId);
    } else {
        updateInterimTranscript(message, segmentId);
    }
});
```

## Text Stream Attributes

Every transcription published by the agent includes these attributes:

| Attribute | Type | Purpose | Example |
|-----------|------|---------|---------|
| `lk.transcribed_track_id` | string | ID of the audio track being transcribed | `"TR_abc123xyz"` |
| `lk.transcription_final` | string | Whether this is final or interim | `"true"` or `"false"` |
| `lk.segment_id` | string | Unique identifier for this speech segment | `"seg_1234"` |

### Why Segment IDs Matter

Speech is broken into **segments** (typically separated by pauses). For each segment:

1. **Interim transcripts** (0-N): Partial results as speech is processed
   - `lk.transcription_final: "false"`
   - Same `segment_id` for all interim results of a segment
   
2. **Final transcript** (1): Polished result when speech ends
   - `lk.transcription_final: "true"`
   - Same `segment_id` as the interim results it replaces

The frontend uses `segment_id` to:
- Replace interim transcripts with final ones
- Avoid duplicate displays
- Track transcript history

## Benefits of Built-in Transcription

### 🎯 Simplicity
- **No manual event handling** - AgentSession does it all
- **No custom data formats** - Uses standard LiveKit text streams
- **Less code** - ~150 lines instead of ~200 lines

### 🔒 Reliability
- **Tested and maintained** by LiveKit team
- **Handles edge cases** automatically (disconnections, late joins, etc.)
- **Proper synchronization** between interim and final transcripts

### 🚀 Features
- **Segment IDs** prevent duplicate displays
- **Track attribution** knows which audio track is transcribed
- **Standard format** works with all LiveKit SDKs (JS, Swift, Android, Flutter)

### 🔄 Compatibility
- Works with **any STT provider** (Deepgram, AssemblyAI, etc.)
- Works with **any VAD provider** (Silero, WebRTC VAD, etc.)
- Frontend code is **framework agnostic** (works in React, Vue, etc.)

## Migrating from Manual to Built-in

If you have an existing manual implementation, here's how to migrate:

### 1. Update Backend

**Before:**
```python
# Custom TranscriptionAgent class
class TranscriptionAgent:
    async def transcribe_track(self, track, participant):
        stt_stream = self.stt.stream()
        async for event in stt_stream:
            await self.ctx.room.local_participant.publish_data(...)
```

**After:**
```python
# Use AgentSession
session = AgentSession(stt=..., vad=...)
await session.start(room=ctx.room)
```

### 2. Update Frontend

**Before:**
```javascript
// Listen for data messages
room.on(RoomEvent.DataReceived, (payload, participant) => {
    const message = new TextDecoder().decode(payload);
    // Parse custom format
});
```

**After:**
```javascript
// Use text stream handler
room.registerTextStreamHandler('lk.transcription', async (reader, participantInfo) => {
    const message = await reader.readAll();
    const isFinal = reader.info.attributes['lk.transcription_final'] === 'true';
    // Handle with proper attributes
});
```

## Advanced: Accessing Transcriptions in Agent

You can listen to transcription events within your agent:

```python
@session.on("conversation_item_added")
def on_transcript_added(item):
    if item.role == "user":
        logger.info(f"Transcribed: {item.content}")
        # Process transcript, store in database, etc.
```

## Configuration Options

### Disable Transcription Output

```python
from livekit.agents import RoomOutputOptions

await session.start(
    room=ctx.room,
    room_output_options=RoomOutputOptions(
        transcription_enabled=False  # Don't publish transcriptions
    ),
)
```

### Disable Transcription Synchronization

By default, transcriptions are synchronized with speech. To send immediately:

```python
await session.start(
    room=ctx.room,
    room_output_options=RoomOutputOptions(
        sync_transcription=False  # Send transcripts immediately
    ),
)
```

## Troubleshooting

### Transcriptions not appearing?

1. **Check agent logs** - Look for STT errors
   ```bash
   python agent.py dev --log-level debug
   ```

2. **Verify text stream handler** - Check it's registered before joining
   ```javascript
   room.registerTextStreamHandler('lk.transcription', handler);
   await room.connect(url, token);
   ```

3. **Check attributes** - Log all attributes to see what's coming through
   ```javascript
   console.log('Attributes:', reader.info.attributes);
   ```

### Duplicate transcripts?

Use segment IDs to deduplicate:

```javascript
const isDuplicate = transcripts.some(t => t.segmentId === segmentId);
if (!isDuplicate) {
    addTranscript(message, segmentId);
}
```

### Interim transcripts not showing?

Enable `interim_results` in STT configuration:

```python
stt=deepgram.STT(
    model="nova-3",
    interim_results=True,  # Must be True for interim transcripts
)
```

## References

- [LiveKit Transcription Documentation](https://docs.livekit.io/agents/build/text/#transcriptions)
- [LiveKit Text Streams Documentation](https://docs.livekit.io/home/client/data/text-streams/)
- [AgentSession API Reference](https://docs.livekit.io/agents/api/python/)
- [Deepgram Plugin Documentation](https://docs.livekit.io/agents/plugins/deepgram/)

## Summary

✅ **Use AgentSession with STT configured**  
✅ **Transcriptions automatically published to `lk.transcription`**  
✅ **Use `registerTextStreamHandler` on frontend**  
✅ **Check `lk.transcription_final` attribute**  
✅ **Use `lk.segment_id` to avoid duplicates**  

This approach is **simpler, more reliable, and better supported** than manual implementations.


