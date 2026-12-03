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

/** Reads the ID3 tags of an audio file and returns a Track. */
export function readTrack(file) {
  return new Promise((resolve) => {
    ID3.loadTags(
      file.name,
      () => {
        const tags = ID3.getAllTags(file.name);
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
 * Downloads the default playlist and reports each track as soon as it is ready.
 * @param {string} baseUrl
 * @param {string[]} fileNames
 * @param {(track: Track) => void} onTrack
 */
export function loadDefaultTracks(baseUrl, fileNames, onTrack) {
  for (const name of [...fileNames].reverse()) {
    fetch(baseUrl + encodeURIComponent(name))
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.blob();
      })
      .then((blob) => readTrack(new Blob([blob], { type: 'audio/mpeg' })))
      .then(onTrack)
      .catch((error) => console.warn(`Could not load "${name}":`, error));
  }
}

/**
 * Collects the audio files of a drop event, including files inside dropped
 * folders where the browser supports it.
 * @param {DataTransfer} dataTransfer
 * @param {(track: Track) => void} onTrack
 */
export function readDroppedTracks(dataTransfer, onTrack) {
  if (dataTransfer.items) {
    for (const item of dataTransfer.items) {
      const entry = item.webkitGetAsEntry();
      if (entry) traverseEntry(entry, onTrack);
    }
    return;
  }

  for (const file of dataTransfer.files) {
    if (/audio\/(mp3|mpeg)/.test(file.type)) {
      readTrack(file).then(onTrack);
    }
  }
}

/** Recursively reads the audio files of a dropped file or folder entry. */
function traverseEntry(entry, onTrack) {
  if (entry.isFile) {
    entry.file((file) => {
      if (/audio\/mp3/.test(file.type)) {
        readTrack(file).then(onTrack);
      }
    });
  } else if (entry.isDirectory) {
    entry.createReader().readEntries((entries) => {
      for (const child of entries) traverseEntry(child, onTrack);
    });
  }
}
