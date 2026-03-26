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
  
  // Get last sync time
  const syncMeta = await db.sync_meta.get('last_sync');
  const lastSyncTime = syncMeta?.lastSyncTime || 0;
  
  console.log(`Pulling changes since ${new Date(lastSyncTime).toLocaleString()}...`);
  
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
      console.log(`Received ${data.length} new/updated records for ${tableName}`);
      
      const camelRecords = data.map(record => ({
        ...toCamelCase(record),
        syncStatus: 'synced' // Mark as synced locally
      }));
      
      await db[tableName].bulkPut(camelRecords);
    }
  }
  
  // Update last sync time
  const currentTime = Date.now();
  await db.sync_meta.put({ id: 'last_sync', lastSyncTime: currentTime });
  return currentTime;
}

export async function syncAll() {
  await pushLocalChanges();
  return await pullRemoteChanges();
}

export async function pushLocalChanges() {
  const tables = ['notes', 'highlights', 'bookmarks'] as const;
  
  for (const tableName of tables) {
    const table = db[tableName];
    
    // Get all records that have changed locally
    const changedRecords = await table
      .where('syncStatus')
      .equals('changed')
      .toArray();
      
    if (changedRecords.length === 0) continue;
    
    console.log(`Pushing ${changedRecords.length} changes for ${tableName}...`);
    
    // Remove the syncStatus field and map to snake_case for Supabase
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
    
    // Update local records to 'synced'
    const ids = changedRecords.map(r => r.id);
    await table.bulkUpdate(ids.map(id => ({
      key: id,
      changes: { syncStatus: 'synced' }
    })));
    
    console.log(`Successfully synced ${tableName}`);
  }
}
