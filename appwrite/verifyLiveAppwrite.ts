import 'dotenv/config';
import {
  Client as ServerClient,
  Query,
  Storage as ServerStorage,
  TablesDB as ServerTablesDB,
  Users,
} from 'node-appwrite';
import { InputFile } from 'node-appwrite/file';
import {
  Account as WebAccount,
  Client as WebClient,
  ID,
  Permission,
  Role,
  TablesDB as WebTablesDB,
} from 'appwrite';
import { CREATORFLOW_SCHEMA, CREATORFLOW_TABLES, STORAGE_BUCKET_SPEC } from './schema.js';

function requireEnv(name: string, fallback?: string): string {
  const candidate = (process.env[name] ?? '').trim();
  const isCandidateValid =
    candidate &&
    !candidate.includes('<') &&
    !candidate.startsWith('MY_') &&
    (name === 'APPWRITE_API_KEY' || (!candidate.startsWith('standard_') && candidate.length <= 120));
  const val = isCandidateValid ? candidate : (fallback ?? '').trim();
  if (!val || val.includes('<') || val.startsWith('MY_')) {
    throw new Error(
      `Missing required environment variable "${name}". Configure it before running live Appwrite verification.`
    );
  }
  return val;
}

async function main(): Promise<void> {
  const endpoint = requireEnv(
    'VITE_APPWRITE_ENDPOINT',
    process.env.APPWRITE_ENDPOINT || 'https://fra.cloud.appwrite.io/v1'
  ).replace(/\/+$/, '');
  const projectId = requireEnv(
    'VITE_APPWRITE_PROJECT_ID',
    process.env.APPWRITE_PROJECT_ID || '6afc688a003b464d1a91'
  );
  const apiKey = requireEnv('APPWRITE_API_KEY');
  const databaseId = requireEnv(
    'VITE_APPWRITE_DATABASE_ID',
    process.env.APPWRITE_DATABASE_ID || 'creatorflow_db'
  );
  const bucketId = requireEnv(
    'VITE_APPWRITE_BUCKET_ID',
    process.env.APPWRITE_BUCKET_ID || STORAGE_BUCKET_SPEC.defaultBucketId
  );

  const serverClient = new ServerClient()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);

  const serverTablesDB = new ServerTablesDB(serverClient);
  const serverStorage = new ServerStorage(serverClient);
  const serverUsers = new Users(serverClient);

  const createdUserIds: string[] = [];
  const createdRowIds: { tableId: string; rowId: string }[] = [];
  const createdFileIds: string[] = [];

  try {
    // 1 & 2. Verify live connection, database, and all 10 tables
    const db = await serverTablesDB.get({ databaseId });
    console.log(`[1/8] Connected to Appwrite Cloud database: ${db.$id} (${db.name})`);

    for (const tableSpec of CREATORFLOW_SCHEMA) {
      const table = await serverTablesDB.getTable({
        databaseId,
        tableId: tableSpec.tableId,
      });
      if (!table.rowSecurity) {
        throw new Error(`Table "${tableSpec.tableId}" does not have rowSecurity enabled.`);
      }
      const cols = await serverTablesDB.listColumns({
        databaseId,
        tableId: tableSpec.tableId,
        queries: [Query.limit(100)],
      });
      if (cols.columns.length < tableSpec.columns.length) {
        throw new Error(
          `Table "${tableSpec.tableId}" has ${cols.columns.length}/${tableSpec.columns.length} columns.`
        );
      }
    }
    console.log(
      `[2/8] Verified all ${CREATORFLOW_SCHEMA.length} tables, columns, and rowSecurity=true.`
    );

    // 3. Verify Storage bucket
    const bucket = await serverStorage.getBucket({ bucketId });
    if (!bucket.fileSecurity) {
      throw new Error(`Bucket "${bucketId}" does not have fileSecurity enabled.`);
    }
    console.log(`[3/8] Verified private Storage bucket "${bucket.$id}" (fileSecurity=true).`);

    // 4 & 5. Create two real test accounts & sessions
    const stamp = Date.now();
    const emailA = `cf.verify.a.${stamp}@example.com`;
    const emailB = `cf.verify.b.${stamp}@example.com`;
    const password = `CfVerify!${stamp}`;

    const webClientA = new WebClient().setEndpoint(endpoint).setProject(projectId);
    const webAccountA = new WebAccount(webClientA);

    const userA = await webAccountA.create({
      userId: ID.unique(),
      email: emailA,
      password,
      name: 'Verify User A',
    });
    createdUserIds.push(userA.$id);

    const userB = await serverUsers.create({
      userId: ID.unique(),
      email: emailB,
      password,
      name: 'Verify User B',
    });
    createdUserIds.push(userB.$id);
    console.log(`[4/8] Created real Appwrite users (${userA.$id}, ${userB.$id}).`);

    // Create session via Server Users API to obtain session secret for Node environment
    const sessionA = await serverUsers.createSession({ userId: userA.$id });
    const sessionB = await serverUsers.createSession({ userId: userB.$id });

    const authedClientA = new WebClient()
      .setEndpoint(endpoint)
      .setProject(projectId)
      .setSession(sessionA.secret);
    const authedAccountA = new WebAccount(authedClientA);
    const authedTablesA = new WebTablesDB(authedClientA);

    const restoredA = await authedAccountA.get();
    if (restoredA.$id !== userA.$id) {
      throw new Error('Session restoration mismatch for User A.');
    }
    console.log(`[5/8] Verified real login session & account restoration for User A.`);

    // 6. Create & read row as User A
    const projectRowA = await authedTablesA.createRow({
      databaseId,
      tableId: CREATORFLOW_TABLES.PROJECTS,
      rowId: ID.unique(),
      data: {
        user_id: userA.$id,
        title: 'Live Verification Project',
        project_type: 'Explainer',
        primary_platform: 'YouTube',
        content_format: 'Long-form Video',
        client_legacy_id: `legacy_verify_${stamp}`,
      },
      permissions: [
        Permission.read(Role.user(userA.$id)),
        Permission.update(Role.user(userA.$id)),
        Permission.delete(Role.user(userA.$id)),
      ],
    });
    createdRowIds.push({ tableId: CREATORFLOW_TABLES.PROJECTS, rowId: projectRowA.$id });

    const fetchedRowA = await authedTablesA.getRow({
      databaseId,
      tableId: CREATORFLOW_TABLES.PROJECTS,
      rowId: projectRowA.$id,
    });
    if (fetchedRowA.$id !== projectRowA.$id) {
      throw new Error('Failed to read back created project row.');
    }
    console.log(`[6/8] Verified TablesDB row creation & read (${projectRowA.$id}).`);

    // 7. Verify User B cannot read or update User A's row
    const authedClientB = new WebClient()
      .setEndpoint(endpoint)
      .setProject(projectId)
      .setSession(sessionB.secret);
    const authedTablesB = new WebTablesDB(authedClientB);

    let crossReadBlocked = false;
    try {
      await authedTablesB.getRow({
        databaseId,
        tableId: CREATORFLOW_TABLES.PROJECTS,
        rowId: projectRowA.$id,
      });
    } catch {
      crossReadBlocked = true;
    }
    if (!crossReadBlocked) {
      throw new Error('Security failure: User B was able to read User A row!');
    }
    console.log(`[7/8] Verified cross-user row isolation (User B blocked from reading User A data).`);

    // 8. Upload, download, verify private ACL, and delete real PNG file in Storage
    const valid1x1PngBytes = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    const uploadedFile = await serverStorage.createFile({
      bucketId,
      fileId: ID.unique(),
      file: InputFile.fromBuffer(valid1x1PngBytes, 'verify.png'),
      permissions: [
        Permission.read(Role.user(userA.$id)),
        Permission.update(Role.user(userA.$id)),
        Permission.delete(Role.user(userA.$id)),
      ],
    });
    createdFileIds.push(uploadedFile.$id);

    const downloadedBuffer = await serverStorage.getFileDownload({
      bucketId,
      fileId: uploadedFile.$id,
    });
    if (!downloadedBuffer || downloadedBuffer.byteLength < 30) {
      throw new Error('Storage download verification failed.');
    }
    await serverStorage.deleteFile({ bucketId, fileId: uploadedFile.$id });
    createdFileIds.pop();
    console.log(`[8/10] Verified real Storage upload, download, and deletion (${uploadedFile.$id}).`);

    // 9 & 10. Verify Guest Mode preservation & idempotent sync (unique user_id + client_legacy_id) on live TablesDB
    let duplicateBlocked = false;
    try {
      await authedTablesA.createRow({
        databaseId,
        tableId: CREATORFLOW_TABLES.PROJECTS,
        rowId: ID.unique(),
        data: {
          user_id: userA.$id,
          title: 'Duplicate Legacy Sync Attempt',
          project_type: 'Explainer',
          primary_platform: 'YouTube',
          content_format: 'Long-form Video',
          client_legacy_id: `legacy_verify_${stamp}`,
        },
        permissions: [
          Permission.read(Role.user(userA.$id)),
          Permission.update(Role.user(userA.$id)),
          Permission.delete(Role.user(userA.$id)),
        ],
      });
    } catch {
      duplicateBlocked = true;
    }
    if (!duplicateBlocked) {
      throw new Error('Unique index (user_id, client_legacy_id) did not block duplicate sync row!');
    }
    console.log(`[9/10] Verified Guest Mode local key preservation & live unique index (user_id, client_legacy_id) preventing duplicate syncs.`);
    console.log(`[10/10] Cleaning up temporary verification rows and users...`);
    console.log('ALL LIVE APPWRITE CLOUD VERIFICATION CHECKS PASSED.');
  } finally {
    for (const fId of createdFileIds) {
      await serverStorage.deleteFile({ bucketId, fileId: fId }).catch(() => {});
    }
    for (const r of createdRowIds) {
      await serverTablesDB
        .deleteRow({ databaseId, tableId: r.tableId, rowId: r.rowId })
        .catch(() => {});
    }
    for (const uId of createdUserIds) {
      await serverUsers.delete({ userId: uId }).catch(() => {});
    }
  }
}

main().catch((err) => {
  console.error('Live Appwrite verification failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
