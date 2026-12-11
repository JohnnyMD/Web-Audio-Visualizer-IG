/**
 * @fileoverview Keeps the user's dropped tracks in IndexedDB, so they come
 * back on the next visit.
 */

/** @typedef {import('./track-loader.js').Track} Track */

/**
 * A saved track: the audio file and its tags.
 *
 * @typedef {Object} TrackRecord
 * @property {!File} file The audio data, with its name and type.
 * @property {string} title The title.
 * @property {string} artist The artist.
 * @property {string} album The album, or an empty string.
 * @property {number=} id The key in the store, set on records read back.
 */

const DB_NAME = 'audio-visualizer';
const DB_VERSION = 1;
/** The object store, keyed by an increasing number: the playlist order. */
const STORE = 'tracks';

/**
 * Turns a track into the record to save. The picture is left out: it is the
 * bundled icon, whose URL changes between builds.
 *
 * @param {!Track} track The track.
 * @return {!TrackRecord} The record.
 */
export function recordFromTrack({ file, title, artist, album }) {
  return { file, title, artist, album };
}

/**
 * Turns a saved record back into a track.
 *
 * @param {!TrackRecord} record The record read from the store.
 * @param {string} picture The URL of the image shown in the playlist.
 * @return {!Track} The track.
 */
export function trackFromRecord({ file, title, artist, album }, picture) {
  return { file, title, artist, album, picture };
}

/**
 * Wraps an IndexedDB request in a promise.
 *
 * @param {!IDBRequest} request The request.
 * @return {!Promise<*>} The request's result.
 */
function settle(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * The saved tracks, in playlist order. Tracks are only appended or removed,
 * so the increasing keys keep the order.
 */
export class TrackStore {
  /** @type {!IDBDatabase} */
  #db;
  /** Whether the browser has been asked to keep the data. */
  #persistRequested = false;

  /**
   * @param {!IDBDatabase} db The open database.
   */
  constructor(db) {
    this.#db = db;
  }

  /**
   * Opens the store.
   *
   * @return {!Promise<?TrackStore>} The store, or null if this browser has
   *     no IndexedDB or won't open it (some private browsing modes).
   */
  static async open() {
    if (typeof indexedDB === 'undefined') return null;
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE, { autoIncrement: true });
      };
      return new TrackStore(await settle(request));
    } catch (error) {
      console.warn('Saved tracks are unavailable:', error);
      return null;
    }
  }

  /**
   * Reads every saved track.
   *
   * @return {!Promise<!Array<!TrackRecord>>} The records in playlist order,
   *     each with its `id`.
   */
  async getAll() {
    const store = this.#db.transaction(STORE).objectStore(STORE);
    const [records, keys] = await Promise.all([settle(store.getAll()), settle(store.getAllKeys())]);
    return records.map((record, i) => ({ ...record, id: keys[i] }));
  }

  /**
   * Saves a track at the end of the playlist.
   *
   * @param {!Track} track The track.
   * @return {!Promise<number>} The key of the saved record. Rejects if the
   *     browser refuses, for example when the storage quota is exceeded.
   */
  async add(track) {
    const id = await this.#write((store) => store.add(recordFromTrack(track)));
    if (!this.#persistRequested) {
      this.#persistRequested = true;
      // Ask the browser not to evict the music when space runs low.
      navigator.storage?.persist?.().catch(() => {});
    }
    return id;
  }

  /**
   * Deletes a saved track.
   *
   * @param {number} id The key of the record.
   * @return {!Promise<void>} Resolves once deleted.
   */
  async delete(id) {
    await this.#write((store) => store.delete(id));
  }

  /**
   * Deletes every saved track.
   *
   * @return {!Promise<void>} Resolves once deleted.
   */
  async clear() {
    await this.#write((store) => store.clear());
  }

  /**
   * Runs one write request and waits for its transaction to commit, so a
   * quota error is reported.
   *
   * @param {function(!IDBObjectStore): !IDBRequest} makeRequest Starts the
   *     request.
   * @return {!Promise<*>} The request's result.
   */
  #write(makeRequest) {
    return new Promise((resolve, reject) => {
      const transaction = this.#db.transaction(STORE, 'readwrite');
      const request = makeRequest(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error ?? request.error);
      transaction.onabort = () => reject(transaction.error ?? new Error('Transaction aborted'));
    });
  }
}
