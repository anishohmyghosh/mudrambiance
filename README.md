# Mudrambiance

A 432 Hz drone that listens to your hands. Hold a mudra in front of your webcam and its chord slowly joins the sound. Each layer is tuned to what the gesture means.

**Live:** https://anishohmyghosh.github.io/mudrambiance/

- 16 one-hand mudras (Gyan, Prithvi, Varuna, Shuni, Surya, Apana, Prana, Vayu, Shunya, Rudra, Kubera, Hridaya, Abhaya, Varada, Mushti, Adi) and 2 two-hand mudras (Anjali, Hakini)
- **Live** mode plays a layer only while you hold the mudra; **Build** mode keeps it after you let go
- Raise your hands to brighten the sound, lower them to soften it
- Pause/Play button (or space); the sound also pauses when you leave the tab
- Every card has a keyboard key to toggle its layer without the camera

Hand tracking runs on-device with [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker). The camera feed never leaves your browser. Headphones recommended.

Run locally: `python3 -m http.server` and open http://localhost:8000 (the camera needs localhost or https).
