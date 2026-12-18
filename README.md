# WatchLog

WatchLog helps you keep track of movies and series, including watched episodes. Your library is saved on your device.

## Run locally

```bash
npm install
npx expo start
```

Movie and series search uses TMDB. For local development, put your TMDB API Read Access Token in `.env.local`:

```env
EXPO_PUBLIC_TMDB_ACCESS_TOKEN=your_token_here
```

`.env.local` is ignored by Git. This token is included in the client app bundle, so treat it as public. A production app should proxy TMDB requests through a server.

## Build an Android APK

This project uses Expo Application Services (EAS). Sign in to an Expo account, then run:

```bash
npx eas-cli@latest build --platform android --profile preview
```

The `preview` profile creates an installable APK. EAS hosts the finished APK and provides a download link. Before building, configure `EXPO_PUBLIC_TMDB_ACCESS_TOKEN` for the EAS `preview` environment in the Expo dashboard or with the EAS CLI; otherwise, search in the downloaded app will not work. Use the `sensitive` visibility because this client-side value is bundled into the app and can be read by its users.

## Publish the APK on GitHub

After the EAS build finishes, download its `.apk` artifact. In the GitHub repository, create a Release, attach the APK, and publish the release. Users can download the APK from the release assets. Android may ask users to allow installation from their browser or file manager.
