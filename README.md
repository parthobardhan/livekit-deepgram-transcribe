# LiveKit Transcribe

A real-time transcription application using **LiveKit Agents** and **Deepgram nova-3 STT model**. This application allows users to join a LiveKit room, speak, and see live transcriptions of all participants powered by Deepgram's advanced speech-to-text technology.

## Features

- 🎙️ **Real-time Speech Recognition** - Uses Deepgram's nova-3 model for accurate transcription
- 🔴 **Live Audio Streaming** - Powered by LiveKit's robust WebRTC infrastructure
- 👥 **Multi-participant Support** - Transcribe multiple speakers in the same room
- 💬 **Interim Results** - See transcription as you speak (interim results)
- 📝 **Final Transcripts** - Get polished, final transcripts with speaker attribution
- 📊 **Audio Visualization** - Real-time audio level indicators
- 💾 **Export Transcripts** - Download transcriptions as text files
- 🎨 **Modern UI** - Beautiful, responsive interface

## Architecture

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│   Browser   │◄───────►│    Node.js   │         │   Python    │
│   Client    │  Token  │    Server    │         │    Agent    │
│  (WebRTC)   │  Gen.   │  (Express)   │         │(AgentSession)│
└─────────────┘         └──────────────┘         └─────────────┘
       │                                                  │
       │               lk.transcription                   │
       │◄─────────────  text stream  ─────────────────────┤
       │                                                  │
       └──────────────► LiveKit Cloud ◄──────────────────┘
                        (WebRTC SFU)
                              │
                              ▼
                      ┌──────────────┐
                      │   Deepgram   │
                      │  nova-3 STT  │
                      └──────────────┘
```

**Key Architecture Features:**

- Uses [LiveKit's built-in transcription forwarding](https://docs.livekit.io/agents/build/text/#transcriptions)
- Transcriptions published on `lk.transcription` text stream topic
- Includes proper attributes: `lk.transcribed_track_id`, `lk.transcription_final`, `lk.segment_id`
- Supports both interim and final transcripts
- No manual data message handling required

## Prerequisites

- **Node.js** (v18 or higher)
- **Python** (3.9 or higher)
- **LiveKit Cloud account** or self-hosted LiveKit server
- **Deepgram API key** (with nova-3 access)

## Setup

### 1. Clone or Create the Project

```bash
cd livekit-transcribe
```

### 2. Install Node.js Dependencies

```bash
npm install
```

### 3. Install Python Dependencies

```bash
# Using pip
pip install -e .

# Or using uv (recommended for faster installs)
uv pip install -e .
```

### 4. Configure Environment Variables

Copy the example environment file:

```bash
cp env.local.example .env.local
```

Edit `.env.local` and add your credentials:

```bash
# LiveKit Configuration
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_api_key
LIVEKIT_API_SECRET=your_api_secret

# Deepgram Configuration
DEEPGRAM_API_KEY=your_deepgram_api_key
```

#### Getting LiveKit Credentials

1. Sign up at [LiveKit Cloud](https://cloud.livekit.io/)
2. Create a new project
3. Copy the WebSocket URL, API Key, and API Secret

#### Getting Deepgram API Key

1. Sign up at [Deepgram](https://console.deepgram.com/)
2. Create a new API key
3. Ensure you have access to the nova-3 model

## Running the Application

You'll need to run **two processes** - the Node.js server and the Python agent.

### Terminal 1: Start the Node.js Server

```bash
npm start
```

This starts the Express server on `http://localhost:3000` which:
- Serves the web interface
- Generates LiveKit access tokens for clients

### Terminal 2: Start the Python Agent

```bash
python agent.py dev
```

This starts the LiveKit agent that:
- Connects to your LiveKit server
- Listens for participants joining rooms
- Transcribes audio using Deepgram nova-3
- Sends transcriptions back to the room

## Usage

1. Open your browser to `http://localhost:3000`
2. Enter a room name (e.g., "transcription-demo")
3. Enter your name
4. Click "Join Room"
5. Allow microphone access when prompted
6. Start speaking! Your speech will be transcribed in real-time
7. Invite others to the same room to transcribe multiple speakers

## How It Works

This application uses [**LiveKit's built-in transcription forwarding**](https://docs.livekit.io/agents/build/text/#transcriptions), which automatically handles all the complexity of publishing transcriptions to the frontend.

### 1. Client Joins Room
- User enters room name and participant name in the browser
- Client requests an access token from the Node.js server
- Client connects to LiveKit room using the token
- Client registers a text stream handler for the `lk.transcription` topic

### 2. Agent Session Starts
- Python agent (running continuously) detects new participant
- Creates an `AgentSession` with Deepgram nova-3 STT configured
- AgentSession **automatically**:
  - Subscribes to participant audio tracks
  - Processes audio through STT pipeline
  - Publishes transcriptions to `lk.transcription` topic
  - Includes proper attributes (segment IDs, final/interim flags, track IDs)

### 3. Transcription Flow (Automatic)
- Deepgram nova-3 receives audio chunks from the agent
- Deepgram returns interim results (partial transcripts)
- **AgentSession automatically publishes** interim transcripts with `lk.transcription_final: "false"`
- When speech ends, Deepgram sends final transcript
- **AgentSession automatically publishes** final transcript with `lk.transcription_final: "true"`

### 4. Client Displays Results
- Browser receives transcriptions via `registerTextStreamHandler`
- Checks `lk.transcription_final` attribute to distinguish interim vs final
- Uses `lk.segment_id` to avoid duplicate transcripts
- Interim results are shown with reduced opacity
- Final transcripts are displayed with participant name and timestamp
- Transcripts can be cleared or downloaded

## Project Structure

```
livekit-transcribe/
├── agent.py              # Python LiveKit agent with Deepgram STT
├── server.js             # Node.js Express server for token generation
├── package.json          # Node.js dependencies
├── pyproject.toml        # Python dependencies
├── env.local.example     # Example environment variables
├── .env.local           # Your environment variables (gitignored)
├── public/
│   ├── index.html       # Main HTML interface
│   ├── app.js           # Client-side JavaScript (LiveKit client)
│   └── styles.css       # CSS styling
└── README.md            # This file
```

## Key Technologies

- **[LiveKit Agents](https://docs.livekit.io/agents/)** - Voice AI agent framework with built-in transcription forwarding
- **[LiveKit Text Streams](https://docs.livekit.io/agents/build/text/#transcriptions)** - Automatic transcription publishing
- **[Deepgram nova-3](https://deepgram.com/)** - AI-powered speech recognition
- **[Silero VAD](https://github.com/snakers4/silero-vad)** - Voice Activity Detection
- **Express.js** - Web server and token generation
- **LiveKit Client SDK** - Browser WebRTC client with text stream support

## Deepgram nova-3 Model

This application uses Deepgram's **nova-3** model, which offers:
- High accuracy transcription
- Real-time streaming support
- Smart formatting (punctuation, capitalization)
- Multiple language support
- Low latency

You can modify the model in `agent.py`:

```python
session = AgentSession(
    stt=deepgram.STT(
        model="nova-3",  # or "nova-2", "base", etc.
        language="en",   # or "es", "fr", etc.
        smart_format=True,
        interim_results=True,
    ),
    vad=silero.VAD.load(),
)
```

## LiveKit Transcription Attributes

When transcriptions are published via the `lk.transcription` topic, they include these attributes:

| Attribute | Description | Example |
|-----------|-------------|---------|
| `lk.transcribed_track_id` | The audio track SID being transcribed | `TR_abc123` |
| `lk.transcription_final` | Whether this is a final transcript | `"true"` or `"false"` |
| `lk.segment_id` | Unique identifier for each speech segment | `seg_456` |

The frontend uses these attributes to:
- Distinguish between interim and final transcripts
- Avoid displaying duplicate transcripts
- Track which audio track is being transcribed
- Display live updates as speech is processed

## Troubleshooting

### Agent not receiving audio
- Check that Deepgram API key is valid and has nova-3 access
- Verify LiveKit credentials are correct
- Ensure agent is running before participants join

### No transcription appearing
- Check browser console for errors
- Verify microphone permissions are granted
- Check agent logs for Deepgram connection issues

### Token generation fails
- Verify LiveKit API key and secret are correct
- Check that `.env.local` file exists and is loaded

### Poor transcription quality
- Check internet connection stability
- Ensure proper microphone configuration
- Verify Deepgram nova-3 model is being used

## Development

### Running in Development Mode

```bash
# Node.js server with auto-reload
npm run dev

# Python agent with debug logging
python agent.py dev --log-level debug
```

### Customizing the Agent

Edit `agent.py` to customize:
- STT model and parameters
- VAD sensitivity
- Transcription processing logic
- Data message format

### Customizing the UI

Edit files in `public/`:
- `index.html` - Structure and content
- `styles.css` - Styling and theme
- `app.js` - Client logic and interactions

## Production Deployment

For production deployment:

1. **Set production environment variables**
2. **Deploy Node.js server** (Heroku, Railway, Render, etc.)
3. **Deploy Python agent** (as a long-running worker process)
4. **Use production LiveKit server**
5. **Enable HTTPS** for web server
6. **Consider scaling** agent instances for multiple rooms

## License

MIT

## Credits

Built with ❤️ using:
- [LiveKit](https://livekit.io/)
- [Deepgram](https://deepgram.com/)
- [LiveKit Agents Framework](https://docs.livekit.io/agents/)

---

**Questions or Issues?** Check the [LiveKit Documentation](https://docs.livekit.io/) or [Deepgram Documentation](https://developers.deepgram.com/).

