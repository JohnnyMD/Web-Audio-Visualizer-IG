import defaultPicture from '../assets/song-icon.png';
import { FileAPIReader, ID3 } from '../vendor/legacy-globals.js';

/**
 * @typedef {object} Track
 * @property {string} title
 * @property {string} artist
 * @property {string} album
 * @property {string} picture image URL shown in the playlist
 * @property {Blob} file the audio data
 */

const ID3_TAGS = ['artist', 'title', 'album', 'picture'];

/** Unique cache key per read: the ID3 reader caches and merges tags by key. */
let readCount = 0;

/** Whether a file looks like an MP3 (the only format the ID3 reader and player expect). */
export function isAudioFile(file) {
  return /^audio\/(mpeg|mp3)$/.test(file.type) || /\.mp3$/i.test(file.name ?? '');
}

/** Reads the ID3 tags of an audio file and returns a Track. */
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
 * Downloads the default playlist one track at a time, in order, reporting
 * each track as soon as it is ready (so the first one can start playing
 * without competing with the others for bandwidth).
 * @param {string} baseUrl
 * @param {string[]} fileNames
 * @param {(track: Track) => void} onTrack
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
 * Collects the audio files of a drop event, including files inside dropped
 * folders where the browser supports it.
 * @param {DataTransfer} dataTransfer
 * @param {(track: Track) => void} onTrack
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

/** Recursively visits the files of a dropped file or folder entry. */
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
