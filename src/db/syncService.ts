import { db } from './database';
import { supabase } from '../lib/supabase';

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
    
    // Remove the syncStatus field before pushing to Supabase 
    // to avoid schema mismatch if Supabase doesn't have this field
    // or to simply keep Supabase records clean
    const pushRecords = changedRecords.map(record => {
      const { syncStatus, ...rest } = record as any;
      return rest;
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
