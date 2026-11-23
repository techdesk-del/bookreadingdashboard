# UrbanGaon Book Reading MIS — React Native (Expo)

Production mobile companion for the UrbanGaon Book Reading Activity MIS, synced in real time with the MongoDB Atlas backend.

## Architecture
- **Framework:** React Native + Expo SDK 52 + TypeScript (strict)
- **Backend:** Connects to the existing Next.js + MongoDB Atlas API (`EXPO_PUBLIC_API_URL`, pre-configured to `https://bookreading-peach.vercel.app`)
- **Real-Time Sync:** Foreground 5-second live sync, AppState resume refresh, pull-to-refresh, and instant sync on every create/update/delete.

## Quick Start
```bash
cd mobile
npm install
npx expo start
```
Scan the QR code with **Expo Go** (iOS / Android), or press `a` for Android Emulator / `i` for iOS Simulator.

## Environment Variables
Edit `mobile/.env` (or change the API Endpoint live inside the **Settings** tab):
```env
EXPO_PUBLIC_API_URL=https://bookreading-peach.vercel.app
```
