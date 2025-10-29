"""
LiveKit Transcription Agent with Deepgram nova-3 STT (Automatic Mode)

This agent uses LiveKit AgentSession's automatic transcription forwarding.
AgentSession automatically publishes transcriptions to the 'lk.transcription' 
text stream topic without requiring manual handling.
"""

import logging
from typing import Any
from dotenv import load_dotenv
from livekit import agents
from livekit.agents import Agent, AgentSession, JobContext, WorkerOptions, cli

# Load environment variables
load_dotenv(".env.local")

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class TranscriptionAgent(Agent):
    """Transcription agent with logging - AgentSession handles forwarding automatically"""
    
    def __init__(self) -> None:
        super().__init__(
            instructions="You are a transcription agent that converts speech to text."
        )
        self.segment_counter = 0
    
    async def on_user_speech_committed(self, message: Any):
        """Log final transcripts (forwarding happens automatically)"""
        self.segment_counter += 1
        logger.info(f"[FINAL] Segment {self.segment_counter}: {message.text}")
    
    async def on_user_speech_provisional(self, message: Any):
        """Log interim transcripts (forwarding happens automatically)"""
        logger.debug(f"[INTERIM] {message.text}")


async def entrypoint(ctx: JobContext):
    """
    Main entrypoint for the transcription agent.
    
    AgentSession with STT configured automatically:
    - Subscribes to participant audio tracks
    - Processes audio through Deepgram STT
    - Publishes transcriptions to 'lk.transcription' text stream topic
    - Includes attributes: lk.transcription_final, lk.segment_id, lk.transcribed_track_id
    
    The callbacks above are just for logging - transcriptions are automatically
    published by AgentSession without any manual handling required.
    """
    logger.info(f"Agent starting - Job ID: {ctx.job.id}")
    
    # Create agent session with Deepgram STT
    # Transcriptions are automatically forwarded to the frontend!
    session = AgentSession(
        stt="deepgram/nova-3:en",  # Deepgram nova-3 model with English language
    )
    
    # Create the transcription agent
    agent = TranscriptionAgent()
    
    # Start the session
    # This automatically enables transcription forwarding to 'lk.transcription' topic
    await session.start(room=ctx.room, agent=agent)
    
    logger.info(f"Connected to room: {ctx.room.name}")
    logger.info("Transcription agent is ready - automatic forwarding enabled")
    logger.info("Transcriptions will be published automatically to 'lk.transcription' text stream")
    logger.info("Waiting for participants to speak...")


if __name__ == "__main__":
    # Run the agent with auto-dispatch configuration
    cli.run_app(
        WorkerOptions(
            entrypoint_fnc=entrypoint,
            # Accept all room requests for automatic dispatch
            worker_type=agents.WorkerType.ROOM,
        )
    )

