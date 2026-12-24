import type { Take } from './take'

const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('moru', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('takes', { keyPath: 'id' })
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error)
})
async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((ok, no) => {
      const tx = db.transaction('takes', mode), r = work(tx.objectStore('takes'))
      tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => no(tx.error)
    })
  } finally { db.close() }
}
/** 표정 기록은 길어서 localStorage 대신 IndexedDB에 둔다. */
export const allTakes = () => run<Take[]>('readonly', (s) => s.getAll())
export const putTake = (t: Take) => run('readwrite', (s) => s.put(t))
export const dropTake = (id: string) => run('readwrite', (s) => s.delete(id))
