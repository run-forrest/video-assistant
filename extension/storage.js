const DB_NAME = 'TriVideoPublisherDB';
export const DRAFT_KEY = 'videoPublisherDraft';
export const RUN_KEY = 'videoPublisherRun';

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('tasks', { keyPath: 'runId' });
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('本地存储被占用，请重新打开侧栏'));
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
  });
}

async function withTasks(mode, work) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('tasks', mode);
    let value;
    tx.oncomplete = () => {
      db.close();
      resolve(value);
    };
    tx.onabort = tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('本地存储失败'));
    };
    const request = work(tx.objectStore('tasks'));
    request.onsuccess = () => {
      value = request.result;
    };
  });
}

export const saveTask = (task) => withTasks('readwrite', (store) => store.put(task));
export const loadTask = (runId) => withTasks('readonly', (store) => store.get(runId));
export const deleteTask = (runId) => withTasks('readwrite', (store) => store.delete(runId));
export const clearTasks = () => withTasks('readwrite', (store) => store.clear());

export async function pruneExpiredTasks(activeRunId, now = Date.now()) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('tasks', 'readwrite');
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onabort = tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('素材清理失败'));
    };
    const request = tx.objectStore('tasks').openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      if (
        cursor.value.runId !== activeRunId &&
        (!Number.isFinite(cursor.value.createdAt) || now - cursor.value.createdAt >= 86_400_000)
      )
        cursor.delete();
      cursor.continue();
    };
  });
}
