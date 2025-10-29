# Transcription Modes

This project supports two ways to handle transcriptions with LiveKit AgentSession.

## Mode 1: Automatic Transcription Forwarding (Recommended)

**File**: `agent_automatic.py`

### How it Works

When you configure `AgentSession` with an STT provider, it **automatically**:
1. Subscribes to participant audio tracks
2. Processes audio through the STT provider (Deepgram)
3. Publishes transcriptions to the `lk.transcription` text stream topic
4. Includes proper attributes:
   - `lk.transcription_final`: `"true"` for final, `"false"` for interim
   - `lk.segment_id`: Unique segment identifier
   - `lk.transcribed_track_id`: The audio track SID being transcribed

### Code Example

```python
session = AgentSession(
    stt="deepgram/nova-3:en",
)

agent = TranscriptionAgent()
await session.start(room=ctx.room, agent=agent)
# That's it! Transcriptions are automatically published.
```

### Frontend Reception

The frontend receives transcriptions via the modern text stream API:

```javascript
room.registerTextStreamHandler('lk.transcription', async (reader, participantInfo) => {
    const message = await reader.readAll();
    const isFinal = reader.info.attributes['lk.transcription_final'] === 'true';
    const segmentId = reader.info.attributes['lk.segment_id'];
    // Display transcription...
});
```

### Pros
- ✅ Simplest code (~40 lines)
- ✅ Follows LiveKit best practices
- ✅ Uses modern text stream API
- ✅ Automatically synchronized
- ✅ Built-in error handling

### Cons
- ❌ Less control over message format
- ❌ Can't add custom metadata easily

### Usage

```bash
python3 agent_automatic.py dev
```

---

## Mode 2: Manual Data Channel Publishing

**File**: `agent.py` (current default)

### How it Works

This approach gives you full control over transcription handling:
1. Override `on_user_speech_committed()` and `on_user_speech_provisional()` callbacks
2. Receive transcription events from AgentSession
3. Manually publish custom JSON messages to the data channel
4. Can add custom fields, filtering, or processing

### Code Example

```python
class TranscriptionAgent(Agent):
    async def on_user_speech_committed(self, message: Any):
        """Called when user speech is finalized"""
        await self._publish_transcript(
            text=message.text,
            is_final=True,
            segment_id=f"segment-{self.segment_counter}"
        )
    
    async def _publish_transcript(self, text: str, is_final: bool, segment_id: str):
        """Publish custom JSON to data channel"""
        message = json.dumps({
            "type": "transcript" if is_final else "interim_transcript",
            "text": text,
            "is_final": is_final,
            "segment_id": segment_id,
            # Can add custom fields here!
        })
        
        await self.session.room.local_participant.publish_data(
            message.encode(),
            reliable=is_final,
            topic="lk.transcription"
        )
```

### Frontend Reception

The frontend receives transcriptions via the data channel fallback:

```javascript
room.on(RoomEvent.DataReceived, (payload, participant, kind, topic) => {
    if (topic === 'lk.transcription') {
        const data = JSON.parse(new TextDecoder().decode(payload));
        const text = data.text;
        const isFinal = data.is_final;
        // Display transcription...
    }
});
```

### Pros
- ✅ Full control over message format
- ✅ Can add custom metadata
- ✅ Can filter or process transcripts before sending
- ✅ Can implement custom logic (commands, triggers, etc.)

### Cons
- ❌ More code to maintain (~110 lines)
- ❌ Requires manual handling of segment IDs
- ❌ Uses data channel instead of text streams

### Usage

```bash
python3 agent.py dev
```

---

## Which Mode Should I Use?

### Use **Automatic Mode** if:
- You want the simplest possible implementation
- You're following LiveKit's recommended patterns
- You don't need custom transcript processing
- You're building a standard transcription app

### Use **Manual Mode** if:
- You need to add custom fields to transcripts
- You want to filter or process transcripts before sending
- You need to integrate with other systems
- You want to implement custom commands or triggers

---

## Switching Between Modes

Both files are included in the project. To switch:

```bash
# Use automatic mode
python3 agent_automatic.py dev

# Use manual mode (default)
python3 agent.py dev
```

You can also rename the files to make one the default:

```bash
# Make automatic mode the default
mv agent.py agent_manual.py
mv agent_automatic.py agent.py
```

---

## Frontend Compatibility

Your frontend (`public/app.js`) already supports both modes:
- Tries `registerTextStreamHandler` first (automatic mode)
- Falls back to `DataReceived` if not available (manual mode)

Both modes work seamlessly with the existing frontend!

---

## References

- [LiveKit Text & Transcriptions](https://docs.livekit.io/agents/build/text/)
- [LiveKit Voice AI Quickstart](https://docs.livekit.io/agents/start/voice-ai/)
- [LiveKit Deepgram Plugin](https://docs.livekit.io/agents/models/stt/plugins/deepgram/)
- [LiveKit Text Streams](https://docs.livekit.io/home/client/data/text-streams/)

