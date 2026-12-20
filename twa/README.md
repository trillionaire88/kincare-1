# Android app for Google Play (Trusted Web Activity)

`android/` is the Android project that puts KinCare on Google Play. It opens
https://kincare-jade.vercel.app full screen in Chrome's engine, so the app is always the live site.
It was generated with Bubblewrap 1.28.1 from `android/twa-manifest.json`
and targets Android 16 (API level 36), which Google Play requires for new apps.

- Package name: `au.kincare.app` (permanent once uploaded to Play; change it before the first upload if you want another).
- Start page: `/`

## Build it

Every pull request that touches `twa/` builds an unsigned release bundle and a debug APK
in GitHub Actions ("Android app (TWA) build"); download them from the run's artifacts.

For the signed upload to Play, on your own computer:

```sh
npm i -g @bubblewrap/cli
cd twa/android
bubblewrap build          # creates or asks for your upload key, then signs app-release-bundle.aab
```

Keep the keystore and its passwords safe and out of git (`*.keystore` is ignored).
Turn on Play App Signing when you create the app in Play Console.

## Link the app to the site (Digital Asset Links)

`/.well-known/assetlinks.json` is served by the site with a placeholder fingerprint.
After the first upload, copy the SHA-256 fingerprint from Play Console
(Test and release > App integrity > App signing key certificate) into
`sha256_cert_fingerprints`, deploy the site, and check it with
https://developers.google.com/digital-asset-links/tools/generator.
Until then the app still works, but shows a browser address bar.

## Change something

Edit `android/twa-manifest.json`, then run `bubblewrap update` in `twa/android`.
Raise `appVersionCode` by 1 for every upload.
