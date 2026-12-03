/**
 * @fileoverview Turns MP3 files into playlist tracks: downloads the default
 * playlist, collects dropped files and folders, and reads ID3 tags.
 */

import defaultPicture from '../assets/song-icon.png';
import { FileAPIReader, ID3 } from '../vendor/legacy-globals.js';

/**
 * A playable track and its metadata.
 *
 * @typedef {Object} Track
 * @property {string} title The title from the ID3 tags, or "Unknown".
 * @property {string} artist The artist from the ID3 tags, or "Unknown
 *     Artist".
 * @property {string} album The album from the ID3 tags, or an empty string.
 * @property {string} picture The URL of the image shown in the playlist.
 * @property {!File} file The audio data.
 */

/** The ID3 tags to read. */
const ID3_TAGS = ['artist', 'title', 'album', 'picture'];

/**
 * The number of files read so far, used to build a unique cache key per
 * read: the ID3 reader caches and merges tags by key.
 */
let readCount = 0;

/**
 * Tells whether a file is an MP3, the only format the ID3 reader and the
 * player expect.
 *
 * @param {!File} file The file to check.
 * @return {boolean} Whether the MIME type or the extension is MP3.
 */
export function isAudioFile(file) {
  return /^audio\/(mpeg|mp3)$/.test(file.type) || /\.mp3$/i.test(file.name ?? '');
}

/**
 * Reads the ID3 tags of an audio file.
 *
 * @param {!File} file The MP3 file.
 * @return {!Promise<!Track>} The track. Missing tags get placeholder values.
 */
export function readTrack(file) {
  const key = `track-${readCount++}`;
  return new Promise((resolve) => {
    ID3.loadTags(
      key,
      () => {
        const tags = ID3.getAllTags(key);
        ID3.clearTags(key);
        resolve({
          artist: tags.artist || 'Unknown Artist',
          title: tags.title || 'Unknown',
          album: tags.album || '',
          // Embedded cover art is not displayed (yet): every track uses the default icon.
          picture: defaultPicture,
          file,
        });
      },
      { tags: ID3_TAGS, dataReader: FileAPIReader(file) },
    );
  });
}

/**
 * Downloads the default playlist one track at a time, in order.
 *
 * Each track is reported as soon as it is ready, so the first one can start
 * playing without competing with the others for bandwidth. Files that fail
 * to load are logged and skipped.
 *
 * @param {string} baseUrl The URL of the folder holding the files, ending
 *     with `/`.
 * @param {!Array<string>} fileNames The file names, in playlist order.
 * @param {function(!Track): void} onTrack Called with each track, in order.
 * @return {!Promise<void>} Resolves once every file has been tried.
 */
export async function loadDefaultTracks(baseUrl, fileNames, onTrack) {
  for (const name of fileNames) {
    try {
      const response = await fetch(baseUrl + encodeURIComponent(name));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const file = new File([await response.blob()], name, { type: 'audio/mpeg' });
      onTrack(await readTrack(file));
    } catch (error) {
      console.warn(`Could not load "${name}":`, error);
    }
  }
}

/**
 * Collects the MP3 files of a drop event, including the files inside dropped
 * folders where the browser supports it.
 *
 * @param {!DataTransfer} dataTransfer The data of the drop event.
 * @param {function(!Track): void} onTrack Called with each MP3 file found,
 *     once its tags are read. Other files are skipped.
 */
export function readDroppedTracks(dataTransfer, onTrack) {
  const addFile = (file) => {
    if (isAudioFile(file)) readTrack(file).then(onTrack);
  };

  const entries = Array.from(dataTransfer.items ?? [], (item) => item.webkitGetAsEntry?.());
  if (entries.length && entries.every(Boolean)) {
    for (const entry of entries) traverseEntry(entry, addFile);
  } else {
    Array.from(dataTransfer.files).forEach(addFile);
  }
}

/**
 * Visits the files of a dropped file or folder entry, recursively.
 *
 * @param {!FileSystemEntry} entry The dropped file or folder.
 * @param {function(!File): void} addFile Called with each file found.
 */
function traverseEntry(entry, addFile) {
  if (entry.isFile) {
    entry.file(addFile);
  } else if (entry.isDirectory) {
    const reader = entry.createReader();
    // readEntries() returns the entries in batches (≤100 in Chrome); read until empty.
    const readBatch = () =>
      reader.readEntries((batch) => {
        if (!batch.length) return;
        for (const child of batch) traverseEntry(child, addFile);
        readBatch();
      });
    readBatch();
  }
}
