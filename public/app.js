/**
 * LiveKit Transcription Client Application
 * 
 * Connects to LiveKit room and displays real-time transcriptions from Deepgram nova-3.
 * Uses LiveKit's text stream API to receive transcriptions on the 'lk.transcription' topic.
 * 
 * References:
 * - https://docs.livekit.io/agents/build/text/#transcriptions
 * - https://docs.livekit.io/home/client/data/text-streams/
 */

class LiveKitTranscriber {
    constructor() {
        this.room = null;
        this.localParticipant = null;
        this.isConnected = false;
        this.isMuted = true;
        this.transcripts = [];
        this.interimTranscript = '';
        this.currentSegmentId = null; // Track current interim segment
        
        this.initializeElements();
        this.attachEventListeners();
    }

    initializeElements() {
        // Connection elements
        this.connectionCard = document.getElementById('connection-card');
        this.roomView = document.getElementById('room-view');
        this.joinForm = document.getElementById('join-form');
        this.roomNameInput = document.getElementById('room-name');
        this.participantNameInput = document.getElementById('participant-name');
        
        // Room elements
        this.connectionStatus = document.getElementById('connection-status');
        this.statusText = document.getElementById('status-text');
        this.roomInfo = document.getElementById('room-info');
        this.leaveBtn = document.getElementById('leave-btn');
        
        // Audio controls
        this.toggleMicBtn = document.getElementById('toggle-mic');
        this.volumeBar = document.getElementById('volume-bar');
        
        // Participants
        this.participantsList = document.getElementById('participants-list');
        
        // Transcription
        this.transcriptionContainer = document.getElementById('transcription-container');
        this.wordCount = document.getElementById('word-count');
        this.clearTranscriptBtn = document.getElementById('clear-transcript');
        this.downloadTranscriptBtn = document.getElementById('download-transcript');
    }

    attachEventListeners() {
        this.joinForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.joinRoom();
        });
        
        this.leaveBtn.addEventListener('click', () => this.leaveRoom());
        this.toggleMicBtn.addEventListener('click', () => this.toggleMicrophone());
        this.clearTranscriptBtn.addEventListener('click', () => this.clearTranscription());
        this.downloadTranscriptBtn.addEventListener('click', () => this.downloadTranscription());
    }

    async joinRoom() {
        const roomName = this.roomNameInput.value.trim();
        const participantName = this.participantNameInput.value.trim();

        if (!roomName || !participantName) {
            alert('Please enter both room name and your name');
            return;
        }

        try {
            this.updateStatus('connecting', 'Connecting...');
            
            // Get access token from server
            const response = await fetch('/api/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roomName, participantName }),
            });

            if (!response.ok) {
                throw new Error('Failed to get access token');
            }

            const { token, url } = await response.json();

            // Create room instance
            this.room = new LivekitClient.Room({
                adaptiveStream: true,
                dynacast: true,
            });

            if (!this.room) {
                throw new Error('Failed to create room instance');
            }

            // Set up room event listeners BEFORE connecting
            this.setupRoomEventListeners();

            // Connect to room
            await this.room.connect(url, token);
            
            if (!this.room.localParticipant) {
                throw new Error('Room connected but localParticipant is null. Check LiveKit server.');
            }
            
            this.localParticipant = this.room.localParticipant;
            this.isConnected = true;

            // Enable microphone by default (muted)
            await this.enableMicrophone();

            // Switch to room view
            this.connectionCard.style.display = 'none';
            this.roomView.style.display = 'block';
            
            this.updateStatus('connected', 'Connected');
            this.roomInfo.textContent = `Room: ${roomName}`;

            console.log('Connected to room:', roomName);

        } catch (error) {
            console.error('❌ Error joining room:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                room: this.room,
                localParticipant: this.room?.localParticipant
            });
            
            let errorMsg = error.message;
            if (error.message.includes('localParticipant')) {
                errorMsg = 'Failed to connect to LiveKit server. Please check:\n' +
                          '1. LiveKit Cloud server is running\n' +
                          '2. Credentials in .env.local are correct\n' +
                          '3. Internet connection is stable';
            }
            
            alert('Failed to join room: ' + errorMsg);
            this.updateStatus('error', 'Connection failed');
        }
    }

    setupRoomEventListeners() {
        // Participant connected
        this.room.on(LivekitClient.RoomEvent.ParticipantConnected, (participant) => {
            this.updateParticipantsList();
        });

        // Participant disconnected
        this.room.on(LivekitClient.RoomEvent.ParticipantDisconnected, (participant) => {
            this.updateParticipantsList();
        });

        // Track subscribed
        this.room.on(LivekitClient.RoomEvent.TrackSubscribed, (track, publication, participant) => {
            if (track.kind === LivekitClient.Track.Kind.Audio) {
                // Attach audio track to play it
                const audioElement = track.attach();
                document.body.appendChild(audioElement);
                audioElement.play();
            }
        });

        // Register text stream handler for LiveKit transcriptions
        // Check if the registerTextStreamHandler method is available (newer SDK versions)
        if (typeof this.room.registerTextStreamHandler === 'function') {
            console.log('✅ Using registerTextStreamHandler (newer API)');
            
            // Transcriptions are published on the 'lk.transcription' topic with attributes:
            // - lk.transcribed_track_id: The audio track being transcribed
            // - lk.transcription_final: "true" for final, "false" for interim
            // - lk.segment_id: Unique identifier for each speech segment
            this.room.registerTextStreamHandler('lk.transcription', async (reader, participantInfo) => {
                try {
                    const message = await reader.readAll();
                    const isFinal = reader.info.attributes['lk.transcription_final'] === 'true';
                    const segmentId = reader.info.attributes['lk.segment_id'];
                    const transcribedTrackId = reader.info.attributes['lk.transcribed_track_id'];
                    
                    // Update transcription display
                    if (isFinal) {
                        this.addFinalTranscript(participantInfo.identity, message, segmentId);
                    } else {
                        this.updateInterimTranscript(message, segmentId);
                    }
                } catch (error) {
                    console.error('Error reading transcription stream:', error);
                }
            });
        } else {
            console.log('⚠️ registerTextStreamHandler not available, using DataReceived fallback');
        }
        
        // Data channel listener for transcriptions
        this.room.on(LivekitClient.RoomEvent.DataReceived, (payload, participant, kind, topic) => {
            // Only process transcription topic
            if (topic === 'lk.transcription') {
                const messageText = new TextDecoder().decode(payload);
                
                try {
                    // Parse JSON message from agent
                    const data = JSON.parse(messageText);
                    const text = data.text;
                    const isFinal = data.is_final;
                    const segmentId = data.segment_id;
                    
                    if (text && text.length > 0) {
                        if (isFinal) {
                            this.addFinalTranscript(participant?.identity || 'Agent', text, segmentId);
                        } else {
                            this.updateInterimTranscript(text, segmentId);
                        }
                    }
                } catch (error) {
                    console.error('Error parsing transcription:', error);
                    // Fallback: treat as plain text if not JSON
                    if (messageText && messageText.length > 0) {
                        this.addFinalTranscript(participant?.identity || 'Unknown', messageText, Date.now().toString());
                    }
                }
            }
        });

        // Connection state changed
        this.room.on(LivekitClient.RoomEvent.ConnectionStateChanged, (state) => {
            if (state === LivekitClient.ConnectionState.Connected) {
                this.updateStatus('connected', 'Connected');
            } else if (state === LivekitClient.ConnectionState.Reconnecting) {
                this.updateStatus('connecting', 'Reconnecting...');
                console.log('Reconnecting...');
            } else if (state === LivekitClient.ConnectionState.Disconnected) {
                this.updateStatus('disconnected', 'Disconnected');
                console.log('Disconnected');
            }
        });

        // Disconnected
        this.room.on(LivekitClient.RoomEvent.Disconnected, () => {
            this.handleDisconnected();
        });
    }

    async enableMicrophone() {
        try {
            await this.room.localParticipant.setMicrophoneEnabled(true);
            this.isMuted = false;
            this.toggleMicBtn.disabled = false;
            this.updateMicButton();
            
            // Set up audio level monitoring
            this.monitorAudioLevel();
            
        } catch (error) {
            console.error('Error enabling microphone:', error);
            alert('Failed to enable microphone: ' + error.message);
        }
    }

    async toggleMicrophone() {
        if (!this.localParticipant) return;

        try {
            this.isMuted = !this.isMuted;
            await this.localParticipant.setMicrophoneEnabled(!this.isMuted);
            this.updateMicButton();
        } catch (error) {
            console.error('Error toggling microphone:', error);
        }
    }

    updateMicButton() {
        if (this.isMuted) {
            this.toggleMicBtn.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 12.5a2.5 2.5 0 002.5-2.5V5a2.5 2.5 0 00-5 0v5A2.5 2.5 0 0010 12.5z"/>
                    <path d="M6.5 10a.5.5 0 00-1 0 4.5 4.5 0 009 0 .5.5 0 00-1 0 3.5 3.5 0 01-7 0z"/>
                    <path d="M10 14v3m-2.5 0h5"/>
                    <line x1="2" y1="2" x2="18" y2="18" stroke="currentColor" stroke-width="2"/>
                </svg>
                Unmute
            `;
            this.toggleMicBtn.classList.add('muted');
        } else {
            this.toggleMicBtn.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 12.5a2.5 2.5 0 002.5-2.5V5a2.5 2.5 0 00-5 0v5A2.5 2.5 0 0010 12.5z"/>
                    <path d="M6.5 10a.5.5 0 00-1 0 4.5 4.5 0 009 0 .5.5 0 00-1 0 3.5 3.5 0 01-7 0z"/>
                    <path d="M10 14v3m-2.5 0h5"/>
                </svg>
                Mute
            `;
            this.toggleMicBtn.classList.remove('muted');
        }
    }

    monitorAudioLevel() {
        if (!this.localParticipant) return;

        const updateLevel = () => {
            if (!this.isConnected) return;

            const audioTrack = Array.from(this.localParticipant.audioTrackPublications.values())[0];
            if (audioTrack && audioTrack.track) {
                // Use the audioLevel property from the track publication
                // audioLevel is a value between 0 and 1
                const level = audioTrack.audioLevel || 0;
                this.volumeBar.style.width = `${level * 100}%`;
            }

            requestAnimationFrame(updateLevel);
        };

        updateLevel();
    }

    updateParticipantsList() {
        if (!this.room) return;

        const participants = Array.from(this.room.remoteParticipants.values());
        
        if (participants.length === 0) {
            this.participantsList.innerHTML = `
                <div class="placeholder">
                    No other visible participants<br>
                    <small style="opacity: 0.6; font-size: 11px;">
                        (Background agents won't appear here)
                    </small>
                </div>
            `;
            return;
        }

        this.participantsList.innerHTML = participants.map(p => `
            <div class="participant-item">
                <div class="participant-avatar">${p.identity.charAt(0).toUpperCase()}</div>
                <div class="participant-name">${p.identity}</div>
                <div class="participant-status ${p.isSpeaking ? 'speaking' : ''}"></div>
            </div>
        `).join('');
    }

    updateInterimTranscript(text, segmentId) {
        // Track interim transcript by segment ID to avoid duplicates
        this.interimTranscript = text;
        this.currentSegmentId = segmentId;
        this.renderTranscription();
    }

    addFinalTranscript(participant, text, segmentId) {
        // Only add if this is a new segment (avoid duplicate final transcripts)
        const isDuplicate = this.transcripts.some(t => t.segmentId === segmentId);
        if (isDuplicate) {
            return;
        }
        
        const timestamp = new Date();
        this.transcripts.push({
            participant,
            text,
            timestamp,
            segmentId,
        });
        
        // Clear interim if it matches this segment
        if (this.currentSegmentId === segmentId) {
            this.interimTranscript = '';
            this.currentSegmentId = null;
        }
        
        this.renderTranscription();
        this.updateWordCount();
    }

    renderTranscription() {
        // Remove placeholder
        const placeholder = this.transcriptionContainer.querySelector('.placeholder');
        if (placeholder && (this.transcripts.length > 0 || this.interimTranscript)) {
            placeholder.remove();
        }

        let html = '';

        // Render final transcripts
        this.transcripts.forEach(({ participant, text, timestamp }) => {
            const time = timestamp.toLocaleTimeString();
            html += `
                <div class="transcript-item">
                    <div class="transcript-meta">
                        <span class="transcript-participant">${participant}</span>
                        <span class="transcript-time">${time}</span>
                    </div>
                    <div class="transcript-text">${text}</div>
                </div>
            `;
        });

        // Render interim transcript
        if (this.interimTranscript) {
            html += `
                <div class="transcript-item interim">
                    <div class="transcript-text">${this.interimTranscript}</div>
                </div>
            `;
        }

        if (html) {
            this.transcriptionContainer.innerHTML = html;
            // Auto-scroll to bottom
            this.transcriptionContainer.scrollTop = this.transcriptionContainer.scrollHeight;
        }
    }

    updateWordCount() {
        const totalWords = this.transcripts.reduce((count, t) => {
            return count + t.text.trim().split(/\s+/).filter(w => w.length > 0).length;
        }, 0);
        
        this.wordCount.textContent = `${totalWords} word${totalWords !== 1 ? 's' : ''}`;
    }

    clearTranscription() {
        if (confirm('Clear all transcriptions?')) {
            this.transcripts = [];
            this.interimTranscript = '';
            this.transcriptionContainer.innerHTML = '<div class="placeholder">Transcription will appear here...</div>';
            this.wordCount.textContent = '0 words';
        }
    }

    downloadTranscription() {
        if (this.transcripts.length === 0) {
            alert('No transcription to download');
            return;
        }

        const content = this.transcripts.map(({ participant, text, timestamp }) => {
            return `[${timestamp.toLocaleString()}] ${participant}: ${text}`;
        }).join('\n\n');

        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `transcription-${Date.now()}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    }

    async leaveRoom() {
        if (this.room) {
            await this.room.disconnect();
            this.handleDisconnected();
        }
    }

    handleDisconnected() {
        this.room = null;
        this.localParticipant = null;
        this.isConnected = false;
        
        // Switch back to connection form
        this.roomView.style.display = 'none';
        this.connectionCard.style.display = 'block';
        
        this.updateStatus('disconnected', 'Disconnected');
    }

    updateStatus(status, message) {
        this.connectionStatus.className = 'status-indicator ' + status;
        this.statusText.textContent = message;
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new LiveKitTranscriber();
});

