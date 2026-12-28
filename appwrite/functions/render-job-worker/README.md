# CreatorFlow Render Job Worker (Appwrite Function)

Server-side Appwrite Function for validating storyboard render requests, enforcing user ownership on `projects` and `render_jobs`, archiving immutable JSON production specification manifests in private Appwrite Storage (`creatorflow_media`), and updating job status cleanly.

## Required Function Environment Variables in Appwrite Console

- `APPWRITE_DATABASE_ID` (default: `creatorflow_db`)
- `APPWRITE_BUCKET_ID` (default: `creatorflow_media`)
- `FFMPEG_WORKER_URL` *(optional)* — Only required if you connect an external FFmpeg video encoding cluster for real `.mp4` transcoding. Without it, the function archives the verified JSON storyboard specification and reports honestly that `.mp4` encoding is unconfigured.

## Required Function Scopes (Appwrite Console -> Function -> Settings -> Scopes)

- `rows.read`, `rows.write`
- `files.read`, `files.write`

## Execute Access

- Grant execute access to `Users` (`Role.users()`). Never grant `Role.any()`.
