# Troubleshooting Guide

## "LivekitClient is not defined" or "registerTextStreamHandler is not a function"

These errors occur when the LiveKit Client SDK fails to load from the CDN or an older version is loaded.

### Solution:

**1. Clear Browser Cache**

The old service worker might be cached:

- **Chrome/Edge:** Press `Ctrl+Shift+Delete` (Windows) or `Cmd+Shift+Delete` (Mac)
  - Select "Cached images and files"
  - Click "Clear data"

- **Firefox:** Press `Ctrl+Shift+Delete` (Windows) or `Cmd+Shift+Delete` (Mac)
  - Select "Cache"
  - Click "Clear Now"

- **Safari:** 
  - Safari → Preferences → Privacy → Manage Website Data
  - Remove All

**2. Hard Refresh**

- **Chrome/Firefox/Edge:** `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
- **Safari:** `Cmd+Option+R`

**3. Restart the Server**

```bash
# Stop the server (Ctrl+C)
# Then restart
npm start
```

**4. Open in Incognito/Private Mode**

This bypasses all cache:
- Chrome: `Ctrl+Shift+N` (Windows) or `Cmd+Shift+N` (Mac)
- Firefox: `Ctrl+Shift+P` (Windows) or `Cmd+Shift+P` (Mac)
- Safari: `Cmd+Shift+N`

Navigate to `http://localhost:3000`

**5. Check Browser Console**

Open Developer Tools (F12), look for:
- ✅ `✅ LiveKit Client SDK loaded successfully` - Good!
- ❌ `❌ LiveKit Client SDK failed to load!` - Bad, check internet connection

**6. Check Internet Connection**

The CDN requires internet access to download:
```
https://cdn.jsdelivr.net/npm/livekit-client@latest/dist/livekit-client.umd.min.js
```

Try opening this URL directly in your browser to verify it loads. You should see the JavaScript file download.

**Note:** The app now automatically detects if `registerTextStreamHandler` is available. If not, it falls back to the older `DataReceived` API. You should see one of these messages in the console:
- ✅ `Using registerTextStreamHandler (newer API)` - Good!
- ⚠️ `registerTextStreamHandler not available, using DataReceived fallback` - Older SDK, but still works

**7. Use Local Installation (Alternative)**

If CDN keeps failing, install locally:

```bash
npm install livekit-client
```

Then update `public/index.html`:
```html
<!-- Replace CDN script with: -->
<script src="/node_modules/livekit-client/dist/livekit-client.umd.min.js"></script>
```

And update `server.js`:
```javascript
app.use('/node_modules', express.static('node_modules'));
```

## Service Worker Errors

The script now automatically unregisters old service workers. If you still see `sw.js` errors:

**Manual Unregister:**

1. Open Developer Tools (F12)
2. Go to **Application** tab (Chrome) or **Storage** tab (Firefox)
3. Click **Service Workers** in the left sidebar
4. Click **Unregister** for any listed service workers
5. Refresh the page

## Content Security Policy Errors

If you see CSP violations, the server now has proper headers set. Make sure you:

1. **Restart the server** after updating
2. **Hard refresh** the browser
3. Check that you're accessing via `http://localhost:3000` (not file://)

## Port Already in Use

If you get `EADDRINUSE`:

```bash
# Find and kill the process
lsof -i :3000
kill -9 <PID>

# Or use a different port
PORT=3001 npm start
```

## LiveKit Connection Errors

If the app loads but can't connect:

**Check Environment Variables:**
```bash
# Make sure .env.local exists
cat .env.local

# Should have:
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_key
LIVEKIT_API_SECRET=your_secret
```

**Test Credentials:**
```bash
curl -X POST http://localhost:3000/api/health
# Should return: {"status":"ok",...}
```

## Agent Not Starting

**Check Python Dependencies:**
```bash
pip list | grep livekit
# Should show:
# livekit-agents
# livekit-plugins-deepgram
# livekit-plugins-silero
```

**Check Deepgram API Key:**
```bash
# In .env.local
echo $DEEPGRAM_API_KEY
```

**Run Agent with Debug Logging:**
```bash
python agent.py dev --log-level debug
```

## No Transcription Appearing

**Check Agent Logs:**
Look for:
```
✅ "Participant joined, starting transcription session"
✅ "Transcription agent is ready and listening"
```

**Check Browser Console:**
Look for:
```
✅ "Transcription stream received from: [name]"
✅ "[FINAL] Segment X: [text]"
```

**Verify Microphone:**
1. Check browser permissions
2. Look for microphone icon in URL bar
3. Test microphone in browser settings

## Still Having Issues?

1. Check all services are running:
   - ✅ Node.js server: `http://localhost:3000`
   - ✅ Python agent: `python agent.py dev`
   - ✅ Browser console: No red errors

2. Check all credentials are valid:
   - ✅ LiveKit URL, API Key, API Secret
   - ✅ Deepgram API Key

3. Try the minimal test:
   ```bash
   # Terminal 1
   npm start
   
   # Terminal 2
   python agent.py dev
   
   # Browser (incognito)
   http://localhost:3000
   ```

4. Check the logs in both terminals for errors

5. If all else fails, try:
   ```bash
   # Clean install
   rm -rf node_modules package-lock.json
   npm install
   
   # Clear Python cache
   find . -type d -name __pycache__ -exec rm -rf {} +
   pip install -e . --force-reinstall
   ```

