# DivaLiskid AI Android App

This is the native Android application shell for DivaLiskid AI.

## Current feature-first interface
- Unified AI workspace entry point
- Research, coding, creative, document, learning and project sections
- Phone assistant setup screen for the exact wake phrase: **Hey DivaLiskid**
- App-awareness and screen-session setup information
- Link to the main DivaLiskid AI web workspace

## Integration stage still required
- Native voice recognition, wake-word detection and speech output
- Android default-assistant role request and supported app launching
- User-approved usage access and MediaProjection screen sharing with visible notification and stop control
- Authenticated API connection to the main application
- Cloud-backed user preferences and project synchronization

The current screen is a feature-first interface. It does not claim that voice recognition, wake-word detection, app monitoring, screen capture or remote administration is already active.

## Android source layout
The Android Gradle plugin uses `app/src/main/java` for Kotlin sources. The launcher activity is located at:
`app/src/main/java/com/divaliskid/ai/MainActivity.kt`
