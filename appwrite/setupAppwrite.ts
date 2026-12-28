import 'dotenv/config';
import {
  Client,
  Permission,
  Query,
  Role,
  Storage,
  TablesDB,
  TablesDBIndexType,
} from 'node-appwrite';
import {
  CREATORFLOW_SCHEMA,
  STORAGE_BUCKET_SPEC,
  type AppwriteColumnDefinition,
} from './schema.js';

const PLACEHOLDERS = new Set([
  'MY_APPWRITE_ENDPOINT',
  'MY_APPWRITE_PROJECT_ID',
  'MY_APPWRITE_API_KEY',
  '<project-id>',
  '<api-key>',
]);

function readRequiredEnv(name: string, fallback?: string): string {
  const candidate = (process.env[name] ?? '').trim();
  const isCandidateValid =
    candidate &&
    !PLACEHOLDERS.has(candidate) &&
    !candidate.includes('<') &&
    (name === 'APPWRITE_API_KEY' || (!candidate.startsWith('standard_') && candidate.length <= 120));
  const val = isCandidateValid ? candidate : (fallback ?? '').trim();
  if (!val || PLACEHOLDERS.has(val) || val.includes('<')) {
    throw new Error(
      `Missing or placeholder environment variable: ${name}. Set it in .env before running appwrite:setup.`
    );
  }
  return val;
}

function isNotFoundError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    Number((err as { code: unknown }).code) === 404
  );
}

function isConflictError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    Number((err as { code: unknown }).code) === 409
  );
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function ensureDatabase(tablesDB: TablesDB, databaseId: string): Promise<string> {
  try {
    await tablesDB.get({ databaseId });
    console.log(`✓ Database "${databaseId}" already exists.`);
    return databaseId;
  } catch (err) {
    if (!isNotFoundError(err)) throw err;
  }

  // Check if a database was already created in Console with auto-generated ID (plan limit = 1 DB)
  const existingList = await tablesDB.list();
  const matchingByName =
    existingList.databases.find((d) => d.name === databaseId || d.$id === databaseId) ||
    existingList.databases[0];

  if (matchingByName) {
    const existingTables = await tablesDB.listTables({ databaseId: matchingByName.$id });
    if (existingTables.tables.length === 0 && matchingByName.$id !== databaseId) {
      // Safe replacement of empty Console-created database shell so $id === "creatorflow_db"
      await tablesDB.delete({ databaseId: matchingByName.$id });
      await tablesDB.create({
        databaseId,
        name: 'creatorflow_db',
        enabled: true,
      });
      console.log(
        `+ Standardized empty database shell (${matchingByName.$id}) to ID "${databaseId}".`
      );
      return databaseId;
    }
    console.log(`✓ Using existing database "${matchingByName.name}" ($id: ${matchingByName.$id}).`);
    return matchingByName.$id;
  }

  await tablesDB.create({
    databaseId,
    name: 'creatorflow_db',
    enabled: true,
  });
  console.log(`+ Created database "${databaseId}".`);
  return databaseId;
}

async function waitForColumnsAvailable(
  tablesDB: TablesDB,
  databaseId: string,
  tableId: string,
  expectedKeys: string[]
): Promise<void> {
  const maxAttempts = 30;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const res = await tablesDB.listColumns({
      databaseId,
      tableId,
      queries: [Query.limit(100)],
    });
    const byKey = new Map(
      res.columns.map((c) => [c.key, (c as { status?: string; error?: string }).status ?? 'available'])
    );
    const failed = res.columns.find(
      (c) => (c as { status?: string }).status === 'failed'
    );
    if (failed) {
      throw new Error(
        `Column "${failed.key}" on table "${tableId}" entered failed state: ${(failed as { error?: string }).error || 'unknown error'}`
      );
    }
    const pending = expectedKeys.some((k) => byKey.get(k) !== 'available');
    if (!pending) return;
    await sleep(750);
  }
  throw new Error(
    `Timed out waiting for columns on table "${tableId}" to become available.`
  );
}

async function createMissingColumn(
  tablesDB: TablesDB,
  databaseId: string,
  tableId: string,
  col: AppwriteColumnDefinition
): Promise<void> {
  try {
    switch (col.type) {
      case 'varchar':
        await tablesDB.createVarcharColumn({
          databaseId,
          tableId,
          key: col.key,
          size: col.size,
          required: col.required,
          ...(col.required ? {} : { xdefault: col.xdefault ?? null }),
          array: col.array ?? false,
          description: col.description,
        });
        break;
      case 'text':
        await tablesDB.createTextColumn({
          databaseId,
          tableId,
          key: col.key,
          required: col.required,
          ...(col.required ? {} : { xdefault: col.xdefault ?? null }),
          array: col.array ?? false,
          description: col.description,
        });
        break;
      case 'enum':
        await tablesDB.createEnumColumn({
          databaseId,
          tableId,
          key: col.key,
          elements: col.elements,
          required: col.required,
          ...(col.required ? {} : { xdefault: col.xdefault ?? null }),
          array: col.array ?? false,
          description: col.description,
        });
        break;
      case 'integer':
        await tablesDB.createIntegerColumn({
          databaseId,
          tableId,
          key: col.key,
          required: col.required,
          min: col.min,
          max: col.max,
          ...(col.required ? {} : { xdefault: col.xdefault ?? null }),
          description: col.description,
        });
        break;
      case 'bigint':
        await tablesDB.createBigIntColumn({
          databaseId,
          tableId,
          key: col.key,
          required: col.required,
          min: col.min,
          max: col.max,
          ...(col.required ? {} : { xdefault: col.xdefault ?? null }),
          description: col.description,
        });
        break;
      case 'boolean':
        await tablesDB.createBooleanColumn({
          databaseId,
          tableId,
          key: col.key,
          required: col.required,
          ...(col.required ? {} : { xdefault: col.xdefault ?? null }),
          description: col.description,
        });
        break;
      case 'datetime':
        await tablesDB.createDatetimeColumn({
          databaseId,
          tableId,
          key: col.key,
          required: col.required,
          ...(col.required ? {} : { xdefault: col.xdefault ?? null }),
          description: col.description,
        });
        break;
    }
    console.log(`  + Created column "${tableId}.${col.key}" (${col.type})`);
  } catch (err) {
    if (isConflictError(err)) {
      console.log(`  ✓ Column "${tableId}.${col.key}" already exists.`);
      return;
    }
    throw err;
  }
}

function mapIndexType(type: 'key' | 'unique' | 'fulltext'): TablesDBIndexType {
  switch (type) {
    case 'unique':
      return TablesDBIndexType.Unique;
    case 'fulltext':
      return TablesDBIndexType.Fulltext;
    case 'key':
    default:
      return TablesDBIndexType.Key;
  }
}

async function ensureTables(tablesDB: TablesDB, databaseId: string): Promise<void> {
  // Users can create rows; rowSecurity restricts read/update/delete to each row's owner permissions
  const tablePermissions = [Permission.create(Role.users())];

  for (const tableSpec of CREATORFLOW_SCHEMA) {
    let tableExists = false;
    try {
      await tablesDB.getTable({ databaseId, tableId: tableSpec.tableId });
      tableExists = true;
      console.log(`✓ Table "${tableSpec.tableId}" already exists.`);
    } catch (err) {
      if (!isNotFoundError(err)) throw err;
    }

    if (!tableExists) {
      await tablesDB.createTable({
        databaseId,
        tableId: tableSpec.tableId,
        name: tableSpec.name,
        permissions: tablePermissions,
        rowSecurity: tableSpec.rowSecurity,
        enabled: true,
        description: tableSpec.description,
      });
      console.log(`+ Created table "${tableSpec.tableId}".`);
    } else {
      await tablesDB.updateTable({
        databaseId,
        tableId: tableSpec.tableId,
        name: tableSpec.name,
        permissions: tablePermissions,
        rowSecurity: tableSpec.rowSecurity,
        enabled: true,
        description: tableSpec.description,
      });
    }

    const existingColumnsRes = await tablesDB.listColumns({
      databaseId,
      tableId: tableSpec.tableId,
      queries: [Query.limit(100)],
    });
    const existingColumnKeys = new Set(existingColumnsRes.columns.map((c) => c.key));

    for (const col of tableSpec.columns) {
      if (!existingColumnKeys.has(col.key)) {
        await createMissingColumn(tablesDB, databaseId, tableSpec.tableId, col);
      }
    }

    await waitForColumnsAvailable(
      tablesDB,
      databaseId,
      tableSpec.tableId,
      tableSpec.columns.map((c) => c.key)
    );

    const existingIndexesRes = await tablesDB.listIndexes({
      databaseId,
      tableId: tableSpec.tableId,
      queries: [Query.limit(100)],
    });
    const existingIndexKeys = new Set(existingIndexesRes.indexes.map((i) => i.key));

    for (const idx of tableSpec.indexes) {
      if (existingIndexKeys.has(idx.key)) {
        continue;
      }
      try {
        await tablesDB.createIndex({
          databaseId,
          tableId: tableSpec.tableId,
          key: idx.key,
          type: mapIndexType(idx.type),
          columns: idx.columns,
        });
        console.log(`  + Created index "${tableSpec.tableId}.${idx.key}" (${idx.type})`);
      } catch (err) {
        if (isConflictError(err)) {
          console.log(`  ✓ Index "${tableSpec.tableId}.${idx.key}" already exists.`);
        } else {
          throw err;
        }
      }
    }
  }
}

async function ensureStorageBucket(storage: Storage, bucketId: string): Promise<void> {
  // Only authenticated users can upload; fileSecurity enforces per-file Role.user($id) access
  const bucketPermissions = [Permission.create(Role.users())];
  const allowedExtensions = [...STORAGE_BUCKET_SPEC.allowedFileExtensions];

  try {
    await storage.getBucket({ bucketId });
    await storage.updateBucket({
      bucketId,
      name: STORAGE_BUCKET_SPEC.name,
      permissions: bucketPermissions,
      fileSecurity: STORAGE_BUCKET_SPEC.fileSecurity,
      enabled: STORAGE_BUCKET_SPEC.enabled,
      maximumFileSize: STORAGE_BUCKET_SPEC.maximumFileSizeBytes,
      allowedFileExtensions: allowedExtensions,
      encryption: true,
      antivirus: true,
    });
    console.log(`✓ Storage bucket "${bucketId}" verified & updated with private fileSecurity.`);
  } catch (err) {
    if (!isNotFoundError(err)) throw err;
    await storage.createBucket({
      bucketId,
      name: STORAGE_BUCKET_SPEC.name,
      permissions: bucketPermissions,
      fileSecurity: STORAGE_BUCKET_SPEC.fileSecurity,
      enabled: STORAGE_BUCKET_SPEC.enabled,
      maximumFileSize: STORAGE_BUCKET_SPEC.maximumFileSizeBytes,
      allowedFileExtensions: allowedExtensions,
      encryption: true,
      antivirus: true,
    });
    console.log(`+ Created private Storage bucket "${bucketId}".`);
  }
}

async function main(): Promise<void> {
  const endpoint = readRequiredEnv(
    'VITE_APPWRITE_ENDPOINT',
    process.env.APPWRITE_ENDPOINT || 'https://fra.cloud.appwrite.io/v1'
  );
  const projectId = readRequiredEnv(
    'VITE_APPWRITE_PROJECT_ID',
    process.env.APPWRITE_PROJECT_ID || '6afc688a003b464d1a91'
  );
  const apiKey = readRequiredEnv('APPWRITE_API_KEY');
  const databaseId = readRequiredEnv(
    'VITE_APPWRITE_DATABASE_ID',
    process.env.APPWRITE_DATABASE_ID || 'creatorflow_db'
  );
  const bucketId = readRequiredEnv(
    'VITE_APPWRITE_BUCKET_ID',
    process.env.APPWRITE_BUCKET_ID || STORAGE_BUCKET_SPEC.defaultBucketId
  );

  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);

  const tablesDB = new TablesDB(client);
  const storage = new Storage(client);

  console.log(`Initializing CreatorFlow Appwrite Cloud schema in "${databaseId}"...`);
  const resolvedDbId = await ensureDatabase(tablesDB, databaseId);
  await ensureTables(tablesDB, resolvedDbId);
  await ensureStorageBucket(storage, bucketId);
  console.log('Appwrite Cloud setup finished cleanly (10 tables + 1 private bucket).');
}

main().catch((err) => {
  console.error('Appwrite setup failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
