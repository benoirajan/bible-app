import { db } from './database';
import { supabase } from '../lib/supabase';

function toSnakeCase(obj: any) {
  const result: any = {};
  for (const key in obj) {
    const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
    result[snakeKey] = obj[key];
  }
  return result;
}

function toCamelCase(obj: any) {
  const result: any = {};
  for (const key in obj) {
    const camelKey = key.replace(/([-_][a-z])/g, group =>
      group.toUpperCase().replace('-', '').replace('_', '')
    );
    result[camelKey] = obj[key];
  }
  return result;
}

export async function pullRemoteChanges() {
  const tables = ['notes', 'highlights', 'bookmarks'] as const;
  const stats = { pulled: 0, ignored: 0 };
  
  const syncMeta = await db.sync_meta.get('last_sync');
  const lastSyncTime = syncMeta?.lastSyncTime || 0;
  
  for (const tableName of tables) {
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .gt('updated_at', lastSyncTime);
      
    if (error) {
      console.error(`Error pulling ${tableName}:`, error);
      throw error;
    }
    
    if (data && data.length > 0) {
      for (const remoteRecord of data) {
        const remote = toCamelCase(remoteRecord);
        const local = await (db[tableName] as any).get(remote.id);
        
        let shouldUpdate = true;
        
        if (local && local.syncStatus === 'changed') {
          // Conflict resolution: last writer wins
          if (remote.updatedAt > local.updatedAt) {
            shouldUpdate = true;
          } else {
            shouldUpdate = false;
            stats.ignored++;
          }
        }
        
        if (shouldUpdate) {
          await (db[tableName] as any).put({
            ...remote,
            syncStatus: 'synced'
          });
          stats.pulled++;
        }
      }
    }
  }
  
  const currentTime = Date.now();
  await db.sync_meta.put({ id: 'last_sync', lastSyncTime: currentTime });
  return { stats, currentTime };
}

export async function pushLocalChanges() {
  const tables = ['notes', 'highlights', 'bookmarks'] as const;
  let pushedCount = 0;
  
  for (const tableName of tables) {
    const table = db[tableName];
    const changedRecords = await table
      .where('syncStatus')
      .equals('changed')
      .toArray();
      
    if (changedRecords.length === 0) continue;
    
    const pushRecords = changedRecords.map(record => {
      const { syncStatus, ...rest } = record as any;
      return toSnakeCase(rest);
    });
    
    const { error } = await supabase
      .from(tableName)
      .upsert(pushRecords);
      
    if (error) {
      console.error(`Error syncing ${tableName}:`, error);
      throw error;
    }
    
    const ids = changedRecords.map(r => r.id);
    await table.bulkUpdate(ids.map(id => ({
      key: id,
      changes: { syncStatus: 'synced' }
    })));
    
    pushedCount += changedRecords.length;
  }
  return pushedCount;
}

export async function syncAll() {
  const pushed = await pushLocalChanges();
  const { stats, currentTime } = await pullRemoteChanges();
  
  console.group('Sync Results');
  console.log(`Pushed: ${pushed} records`);
  console.log(`Pulled: ${stats.pulled} records`);
  console.log(`Ignored (Conflict): ${stats.ignored} records`);
  console.groupEnd();
  
  return currentTime;
}
