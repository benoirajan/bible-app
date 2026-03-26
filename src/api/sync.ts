export interface SyncData {
  notes: any[];
  highlights: any[];
  bookmarks: any[];
}

export async function mockSyncApi(data: SyncData) {
  console.log('Syncing data to server:', data);
  
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  return {
    success: true,
    serverTime: Date.now()
  };
}
