import type { SchemaVersion } from '@/types';

/**
 * A migration function that transforms data from one schema version to the next
 */
type MigrationFn = () => void;

/**
 * Registry of migrations by version number.
 * Each migration transforms data from version N-1 to version N.
 */
const migrations: Map<SchemaVersion, MigrationFn> = new Map();

/**
 * Storage key prefix used by the persistence layer
 */
const KEY_PREFIX = 'rpdf:';

/**
 * Helper to get all localStorage keys with the app prefix
 */
function getAppKeys(): string[] {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(KEY_PREFIX)) {
      keys.push(key);
    }
  }
  return keys;
}

/**
 * Helper to safely parse JSON with error handling
 */
function safeParseJSON<T>(value: string): T | null {
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

/**
 * Helper to safely get and parse a localStorage item
 */
function getStorageItem<T>(key: string): T | null {
  const value = localStorage.getItem(key);
  if (value === null) {
    return null;
  }
  return safeParseJSON<T>(value);
}

/**
 * Helper to set a localStorage item with JSON serialization
 */
function setStorageItem<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

// ============================================================================
// Migration: Version 0 -> 1 (Initial schema)
// ============================================================================
migrations.set(1, () => {
  console.warn('[Migration] Running migration to v1 (initial schema)');

  // This is the initial version, so we need to handle any legacy data
  // that might exist from before the versioning system was in place

  const keys = getAppKeys();

  for (const key of keys) {
    const value = localStorage.getItem(key);
    if (!value) continue;

    // Check if the data needs date conversion
    // Old format might have date strings without the __type wrapper
    try {
      const parsed = JSON.parse(value);

      if (typeof parsed === 'object' && parsed !== null) {
        const updated = migrateObjectDates(parsed);
        if (updated !== parsed) {
          localStorage.setItem(key, JSON.stringify(updated));
        }
      }
    } catch {
      // If parsing fails, leave the data as is
      console.warn(`[Migration] Could not parse data for key: ${key}`);
    }
  }

  console.warn('[Migration] Migration to v1 complete');
});

/**
 * Recursively migrate date strings to the wrapped format
 */
function migrateObjectDates(obj: unknown): unknown {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(migrateObjectDates);
  }

  if (typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      // Check for ISO date strings
      if (
        typeof value === 'string' &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)
      ) {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          result[key] = { __type: 'Date', value: value };
          continue;
        }
      }
      result[key] = migrateObjectDates(value);
    }
    return result;
  }

  return obj;
}

// ============================================================================
// Migration: Version 1 -> 2 (Example future migration)
// ============================================================================
// migrations.set(2, () => {
//   console.warn('[Migration] Running migration to v2');
//
//   // Example: Add a new field to all documents
//   const documentIndexKey = 'rpdf:document_index';
//   const documentIndex = getStorageItem<string[]>(documentIndexKey) ?? [];
//
//   for (const hash of documentIndex) {
//     const docKey = `rpdf:documents:${hash}`;
//     const doc = getStorageItem<Record<string, unknown>>(docKey);
//     if (doc) {
//       // Add new field with default value
//       doc.newField = 'default_value';
//       setStorageItem(docKey, doc);
//     }
//   }
//
//   console.warn('[Migration] Migration to v2 complete');
// });

/**
 * Run all migrations from fromVersion to toVersion
 * @param fromVersion Current schema version in storage
 * @param toVersion Target schema version
 */
export function migrate(fromVersion: SchemaVersion, toVersion: SchemaVersion): void {
  if (typeof window === 'undefined') {
    // Skip migrations in SSR context
    return;
  }

  if (fromVersion >= toVersion) {
    console.log(`[Migration] No migrations needed (current: v${fromVersion}, target: v${toVersion})`);
    return;
  }

  console.log(`[Migration] Starting migrations from v${fromVersion} to v${toVersion}`);

  for (let version = fromVersion + 1; version <= toVersion; version++) {
    const migration = migrations.get(version);

    if (migration) {
      try {
        console.log(`[Migration] Running migration to v${version}...`);
        migration();
        console.log(`[Migration] Successfully migrated to v${version}`);
      } catch (error) {
        console.error(`[Migration] Failed to migrate to v${version}:`, error);
        throw new MigrationError(
          `Migration to v${version} failed`,
          version,
          error instanceof Error ? error : undefined
        );
      }
    } else {
      console.warn(`[Migration] No migration found for v${version}, skipping`);
    }
  }

  console.log(`[Migration] All migrations complete (now at v${toVersion})`);
}

/**
 * Error thrown when a migration fails
 */
export class MigrationError extends Error {
  constructor(
    message: string,
    public readonly targetVersion: SchemaVersion,
    public readonly cause?: Error
  ) {
    super(message);
    this.name = 'MigrationError';
  }
}

/**
 * Register a custom migration (useful for testing or extensions)
 * @param version The version this migration migrates TO
 * @param fn The migration function
 */
export function registerMigration(version: SchemaVersion, fn: MigrationFn): void {
  if (migrations.has(version)) {
    console.warn(`[Migration] Overwriting existing migration for v${version}`);
  }
  migrations.set(version, fn);
}

/**
 * Check if a migration exists for a specific version
 * @param version The version to check
 */
export function hasMigration(version: SchemaVersion): boolean {
  return migrations.has(version);
}

/**
 * Get the highest migration version available
 */
export function getLatestMigrationVersion(): SchemaVersion {
  let maxVersion = 0;
  for (const version of migrations.keys()) {
    if (version > maxVersion) {
      maxVersion = version;
    }
  }
  return maxVersion;
}

/**
 * Backup current data before running migrations
 * Returns a snapshot that can be restored if migration fails
 */
export function createBackup(): Map<string, string> {
  const backup = new Map<string, string>();
  const keys = getAppKeys();

  for (const key of keys) {
    const value = localStorage.getItem(key);
    if (value !== null) {
      backup.set(key, value);
    }
  }

  return backup;
}

/**
 * Restore data from a backup
 * @param backup The backup created by createBackup()
 */
export function restoreBackup(backup: Map<string, string>): void {
  // Clear current app data
  const currentKeys = getAppKeys();
  for (const key of currentKeys) {
    localStorage.removeItem(key);
  }

  // Restore backup
  for (const [key, value] of backup.entries()) {
    localStorage.setItem(key, value);
  }
}

/**
 * Run migrations with automatic backup and rollback on failure
 * @param fromVersion Current schema version
 * @param toVersion Target schema version
 */
export function migrateWithBackup(
  fromVersion: SchemaVersion,
  toVersion: SchemaVersion
): void {
  if (fromVersion >= toVersion) {
    return;
  }

  const backup = createBackup();

  try {
    migrate(fromVersion, toVersion);
  } catch (error) {
    console.error('[Migration] Migration failed, restoring backup...');
    restoreBackup(backup);
    console.warn('[Migration] Backup restored');
    throw error;
  }
}

// Export helper functions for use in custom migrations
export { getAppKeys, safeParseJSON, getStorageItem, setStorageItem };
