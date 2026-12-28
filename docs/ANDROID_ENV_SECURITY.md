# CreatorFlow Android — Environment Variables & Security Guide

## 1. Public Variables Manifest (`config/android-env.public.json`)

For security, **`.env` files and secret API keys are never committed to GitHub or packaged inside the Android APK**.
All public, non-secret frontend configuration values are documented safely in `config/android-env.public.json` and configured in **GitHub Settings → Secrets and variables → Actions → Variables**:

| Variable | Type | Purpose |
| --- | --- | --- |
| `VITE_APPWRITE_ENDPOINT` | Public Var | Appwrite Cloud public endpoint (`https://fra.cloud.appwrite.io/v1`) |
| `VITE_APPWRITE_PROJECT_ID` | Public Var | Appwrite Cloud public project ID (`6afc688a003b464d1a91`) |
| `VITE_APPWRITE_DATABASE_ID` | Public Var | Appwrite TablesDB ID (`creatorflow_db`) |
| `VITE_APPWRITE_BUCKET_ID` | Public Var | Appwrite Storage Bucket ID (`creatorflow_media`) |
| `VITE_API_BASE_URL` | Optional Public Var (`https://`) | Hosted Express backend origin for Gemini AI, FFmpeg, and account deletion |
| `VITE_AUTH_REDIRECT_URL` | Optional Public Var | Explicit OAuth redirect URL (defaults to runtime origin if empty) |
| `VITE_APPWRITE_RENDER_FUNCTION_ID` | Optional Public Var | Optional Appwrite Function ID for render jobs |

> **Important Note on `VITE_API_BASE_URL`**: If left empty during APK builds, standalone APKs will run Guest Mode, local workspace (`creatorflow_workspace_v2`), and Appwrite Cloud features normally, while Gemini AI, FFmpeg server rendering, and server-side account deletion will remain unavailable until an HTTPS backend URL is provided.

## 2. Server-Only Secrets (Never Stored in Git or APK)

- `GEMINI_API_KEY` — Server-side only (Express `/api/ai/*`).
- `APPWRITE_API_KEY` — Server-side / admin CLI only (Express `/api/account/delete` & `npm run appwrite:setup`).

Never prefix these with `VITE_`, never commit them into repository files, and never pass them into the Android APK build workflow.
