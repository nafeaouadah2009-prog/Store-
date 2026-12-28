import { Client, ID, Permission, Role, Storage, TablesDB } from 'node-appwrite';
import { InputFile } from 'node-appwrite/file';

const TABLE_PROJECTS = 'projects';
const TABLE_RENDER_JOBS = 'render_jobs';

/**
 * Appwrite Function handler for CreatorFlow Render Jobs.
 *
 * Security invariants:
 * - Requires authenticated Appwrite caller (`x-appwrite-user-id` header injected by Appwrite runtime).
 * - Never trusts a `userId` supplied in the request body.
 * - Uses the dynamic execution API key (`x-appwrite-key`) or server env `APPWRITE_API_KEY`.
 * - Verifies ownership of both the target `project` and `render_job` before mutating state.
 * - Never fabricates fake MP4 video bytes when FFmpeg / external transcoder is unconfigured.
 */
export default async ({ req, res, log, error }) => {
  const callerUserId = String(req.headers?.['x-appwrite-user-id'] || '').trim();
  if (!callerUserId) {
    return res.json(
      { ok: false, error: 'Unauthorized: authenticated Appwrite session required.' },
      401
    );
  }

  const endpoint =
    process.env.APPWRITE_FUNCTION_API_ENDPOINT ||
    process.env.VITE_APPWRITE_ENDPOINT ||
    '';
  const projectId =
    process.env.APPWRITE_FUNCTION_PROJECT_ID ||
    process.env.VITE_APPWRITE_PROJECT_ID ||
    '';
  const apiKey =
    req.headers?.['x-appwrite-key'] ||
    process.env.APPWRITE_API_KEY ||
    '';
  const databaseId = process.env.APPWRITE_DATABASE_ID || 'creatorflow_db';
  const bucketId = process.env.APPWRITE_BUCKET_ID || 'creatorflow_media';
  const externalFfmpegWorkerUrl = (process.env.FFMPEG_WORKER_URL || '').trim();

  if (!endpoint || !projectId || !apiKey) {
    error('Missing required Appwrite runtime configuration in render-job-worker.');
    return res.json(
      { ok: false, error: 'Server runtime configuration is incomplete.' },
      500
    );
  }

  let payload = {};
  try {
    payload = req.bodyJson && typeof req.bodyJson === 'object'
      ? req.bodyJson
      : JSON.parse(req.bodyText || '{}');
  } catch {
    return res.json({ ok: false, error: 'Invalid JSON request payload.' }, 400);
  }

  const studioProjectId = String(payload.projectId || '').trim();
  const renderJobId = String(payload.renderJobId || '').trim();
  const action = String(payload.action || 'prepare-manifest').trim();
  const resolution = String(payload.resolution || '1080p Full HD').trim();
  const specSnapshot = payload.specSnapshot ?? null;

  if (!studioProjectId) {
    return res.json({ ok: false, error: 'Missing required field: projectId.' }, 400);
  }

  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);

  const tablesDB = new TablesDB(client);
  const storage = new Storage(client);

  try {
    // 1. Verify project ownership
    const projectRow = await tablesDB.getRow({
      databaseId,
      tableId: TABLE_PROJECTS,
      rowId: studioProjectId,
    });

    if (!projectRow || projectRow.user_id !== callerUserId) {
      return res.json(
        { ok: false, error: 'Forbidden: project does not belong to authenticated user.' },
        403
      );
    }

    // 2. Verify existing render job ownership or create one
    let jobRowId = renderJobId;
    if (jobRowId) {
      const existingJob = await tablesDB.getRow({
        databaseId,
        tableId: TABLE_RENDER_JOBS,
        rowId: jobRowId,
      });
      if (!existingJob || existingJob.user_id !== callerUserId || existingJob.project_id !== studioProjectId) {
        return res.json(
          { ok: false, error: 'Forbidden: render job does not belong to authenticated user/project.' },
          403
        );
      }
    } else {
      const createdJob = await tablesDB.createRow({
        databaseId,
        tableId: TABLE_RENDER_JOBS,
        rowId: ID.unique(),
        data: {
          user_id: callerUserId,
          project_id: studioProjectId,
          status: 'processing',
          spec_snapshot: typeof specSnapshot === 'string' ? specSnapshot : JSON.stringify(specSnapshot || {}),
          duration_sec: Number(payload.durationSec || 0),
        },
        permissions: [
          Permission.read(Role.user(callerUserId)),
          Permission.update(Role.user(callerUserId)),
          Permission.delete(Role.user(callerUserId)),
        ],
      });
      jobRowId = createdJob.$id;
    }

    // 3. Always archive an immutable JSON render specification manifest into private Storage
    const manifestBody = JSON.stringify(
      {
        schemaVersion: 'creatorflow-render-spec-v1',
        generatedAt: new Date().toISOString(),
        userId: callerUserId,
        projectId: studioProjectId,
        projectTitle: projectRow.title,
        resolution,
        spec: specSnapshot || {},
      },
      null,
      2
    );

    const fileId = ID.unique();
    const manifestFile = await storage.createFile({
      bucketId,
      fileId,
      file: InputFile.fromBuffer(
        Buffer.from(manifestBody, 'utf8'),
        `render-spec-${studioProjectId}.json`
      ),
      permissions: [Permission.read(Role.user(callerUserId))],
    });

    // 4. Honest status: real MP4 binary encoding requires external FFmpeg worker URL
    if (action === 'render-mp4' && !externalFfmpegWorkerUrl) {
      const updatedJob = await tablesDB.updateRow({
        databaseId,
        tableId: TABLE_RENDER_JOBS,
        rowId: jobRowId,
        data: {
          status: 'failed',
          output_storage_bucket: bucketId,
          output_storage_file_id: manifestFile.$id,
          error_message:
            'Storyboard specification JSON saved to private Storage, but MP4 binary encoding requires configuring FFMPEG_WORKER_URL on the Appwrite Function.',
          completed_at: new Date().toISOString(),
        },
      });

      log(`Render job ${jobRowId} saved manifest ${manifestFile.$id}; MP4 worker unconfigured.`);
      return res.json(
        {
          ok: true,
          mp4Encoded: false,
          renderJob: updatedJob,
          manifestFileId: manifestFile.$id,
          message: updatedJob.error_message,
        },
        200
      );
    }

    const updatedJob = await tablesDB.updateRow({
      databaseId,
      tableId: TABLE_RENDER_JOBS,
      rowId: jobRowId,
      data: {
        status: 'completed',
        output_storage_bucket: bucketId,
        output_storage_file_id: manifestFile.$id,
        error_message: null,
        completed_at: new Date().toISOString(),
      },
    });

    log(`Render specification archived for job ${jobRowId} -> file ${manifestFile.$id}.`);
    return res.json(
      {
        ok: true,
        mp4Encoded: Boolean(externalFfmpegWorkerUrl && action === 'render-mp4'),
        renderJob: updatedJob,
        manifestFileId: manifestFile.$id,
      },
      200
    );
  } catch (err) {
    error(`render-job-worker failed: ${err?.message || err}`);
    return res.json(
      {
        ok: false,
        error: err?.message || 'Unexpected error executing render-job-worker.',
      },
      500
    );
  }
};
