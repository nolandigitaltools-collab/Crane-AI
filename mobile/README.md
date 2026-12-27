# Crested Crane AI Android app

This directory's Android project is generated during the GitHub Actions build.
The app is a Capacitor Android shell around the production Next.js site:

- Website: https://crane-ai-web.onrender.com
- Backend API remains on the existing FastAPI/Render deployment.
- Native Android sharing is provided by Capacitor Share.
- The Android APK is built in GitHub Actions; no local Android Studio setup is required.

## Build

Open the repository's **Actions** tab, select **Build Crested Crane AI Android APK**,
choose **Run workflow**, and download the `crested-crane-ai-debug-apk` artifact
from the completed run.

The first version requires an internet connection to load the hosted application.
Offline caching, push notifications, and native file upload support are separate
implementation steps and are not claimed as enabled by this shell build.
