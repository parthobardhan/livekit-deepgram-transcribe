"""
LiveKit Transcription Agent with Deepgram nova-3 STT

This agent manually handles STT and publishes transcriptions to the frontend
via data channels on the 'transcription' topic.
"""

import asyncio
import json
import logging
from dotenv import load_dotenv
from livekit import agents, rtc
from livekit.agents import JobContext, WorkerOptions, cli
from livekit.plugins import deepgram, silero

# Load environment variables
load_dotenv(".env.local")

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


async def entrypoint(ctx: JobContext):
    """
    Main entrypoint for the transcription agent.
    
    Manually sets up STT to transcribe participant audio and forwards transcriptions
    to the frontend via data channel on the 'transcription' topic.
    """
    logger.info(f"Agent starting - Job ID: {ctx.job.id}")
    
    # Connect to the room first
    await ctx.connect()
    logger.info(f"Connected to room: {ctx.room.name}")
    
    # Wait for a participant to join
    participant = await ctx.wait_for_participant()
    logger.info(f"Participant joined: {participant.identity}")
    
    # Create Deepgram STT instance
    stt = deepgram.STT(
        model="nova-3",
        language="en",
        smart_format=True,
        interim_results=True,
    )
    
    # Create Silero VAD instance
    vad = silero.VAD.load()
    
    logger.info("Transcription agent is ready and listening")
    
    # Set up audio track subscription handler
    @ctx.room.on("track_subscribed")
    def on_track_subscribed(
        track: rtc.Track,
        publication: rtc.TrackPublication,
        participant: rtc.RemoteParticipant,
    ):
        """Called when we subscribe to a participant's audio track"""
        if track.kind != rtc.TrackKind.KIND_AUDIO:
            logger.debug(f"Skipping non-audio track: {track.kind}")
            return
        
        logger.info(f"Audio track subscribed: {participant.identity}")
        
        # Define async handler for track processing
        async def handle_track():
            # Create audio stream from the track
            audio_stream = rtc.AudioStream(track)
            
            # Start STT stream
            stt_stream = stt.stream()
            segment_counter = 0
            audio_frame_count = 0
            
            async def process_audio():
                """Process audio frames through VAD and STT"""
                nonlocal audio_frame_count
                async for event in audio_stream:
                    audio_frame_count += 1
                    if audio_frame_count % 1000 == 0:  # Log every 1000 frames (~10 seconds)
                        logger.debug(f"Processed {audio_frame_count} audio frames")
                    # Push audio to STT
                    stt_stream.push_frame(event.frame)
            
            async def process_transcripts():
                """Process transcription results and publish via data channel"""
                nonlocal segment_counter
                
                async for event in stt_stream:
                    # Check if alternatives exist and have content
                    if not event.alternatives or len(event.alternatives) == 0:
                        continue
                    
                    transcript_text = event.alternatives[0].text
                    # Deepgram uses 'type' attribute: 'Results' for final, 'PartialTranscript' for interim
                    # Or check 'is_final' on the alternative itself
                    is_final = getattr(event, 'is_final', False) or \
                               getattr(event.alternatives[0], 'is_final', False) or \
                               (hasattr(event, 'type') and event.type == 'Results')
                    
                    if not transcript_text or transcript_text.strip() == "":
                        continue
                    
                    # Create segment ID for this transcript
                    if is_final:
                        segment_counter += 1
                    segment_id = f"segment-{segment_counter}"
                    
                    # Create message payload
                    message = json.dumps({
                        "type": "transcript" if is_final else "interim_transcript",
                        "text": transcript_text,
                        "is_final": is_final,
                        "track_id": track.sid,
                        "segment_id": segment_id,
                        "timestamp": asyncio.get_event_loop().time()
                    })
                    
                    # Publish to data channel with 'lk.transcription' topic
                    try:
                        await ctx.room.local_participant.publish_data(
                            message.encode(),
                            reliable=is_final,  # Reliable for final, unreliable for interim
                            topic="lk.transcription"
                        )
                        # Log transcripts at DEBUG level only
                        logger.debug(f"{'[FINAL]' if is_final else '[INTERIM]'} {transcript_text}")
                    except Exception as e:
                        logger.error(f"Error publishing transcript: {e}")
                        logger.exception(e)
            
            # Run both processors concurrently
            await asyncio.gather(process_audio(), process_transcripts())
        
        # Start the async handler as a background task
        asyncio.create_task(handle_track())
    
    # Keep the agent running
    await asyncio.Event().wait()


if __name__ == "__main__":
    # Run the agent
    cli.run_app(
        WorkerOptions(
            entrypoint_fnc=entrypoint,
            worker_type=agents.WorkerType.ROOM,
        )
    )

