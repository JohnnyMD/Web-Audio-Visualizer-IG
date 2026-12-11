/**
 * @fileoverview Turns audio files into playlist tracks: downloads the default
 * playlist, collects dropped files and folders, and reads their titles and
 * artists from ID3 tags or file names.
 */

import defaultPicture from '../assets/song-icon.png';
import { FileAPIReader, ID3 } from '../vendor/legacy-globals.js';

/**
 * A playable track and its metadata.
 *
 * @typedef {Object} Track
 * @property {string} title The title from the ID3 tags or the file name, or
 *     "Unknown".
 * @property {string} artist The artist from the ID3 tags or the file name,
 *     or "Unknown Artist".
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
 * The audio formats the player accepts, by file extension, as the MIME type
 * to ask the browser about. wavesurfer.js decodes files with the browser's
 * `decodeAudioData()`, so any format the browser can play works.
 */
const FORMAT_BY_EXTENSION = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  flac: 'audio/flac',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/ogg; codecs=opus',
};

/** Other MIME types that systems report for the formats above. */
const MIME_ALIASES = {
  'audio/mp3': 'audio/mpeg',
  'audio/x-wav': 'audio/wav',
  'audio/wave': 'audio/wav',
  'audio/vnd.wave': 'audio/wav',
  'audio/x-flac': 'audio/flac',
  'audio/x-m4a': 'audio/mp4',
  'audio/opus': 'audio/ogg; codecs=opus',
};

const SUPPORTED_TYPES = new Set(Object.values(FORMAT_BY_EXTENSION));

/**
 * Extensions of audio formats that no browser plays. Dropping one of these is
 * reported, while other files (cover images, `.cue` sheets) are ignored.
 */
const UNPLAYABLE_AUDIO_EXTENSIONS = new Set([
  'aif',
  'aiff',
  'alac',
  'ape',
  'dsf',
  'mka',
  'wma',
  'wv',
]);

/** Whether this browser can play each MIME type, filled in on first use. */
const playableTypes = new Map();

/**
 * Gets the lowercase extension of a file name.
 *
 * @param {string} name The file name.
 * @return {string} The extension without the dot, or an empty string.
 */
const extensionOf = (name) => /\.([^./]+)$/.exec(name)?.[1].toLowerCase() ?? '';

/**
 * Finds the audio format of a file from its extension, or from its MIME type
 * when the extension is unknown.
 *
 * @param {{name: (string|undefined), type: string}} file The file.
 * @return {?string} The MIME type of a supported format, such as
 *     `audio/flac`, or null.
 */
export function audioFormatOf(file) {
  const byExtension = FORMAT_BY_EXTENSION[extensionOf(file.name ?? '')];
  if (byExtension) return byExtension;
  const type = MIME_ALIASES[file.type] ?? file.type;
  return SUPPORTED_TYPES.has(type) ? type : null;
}

/**
 * Asks the browser whether it can play a MIME type.
 *
 * @param {string} type The MIME type, such as `audio/flac`.
 * @return {boolean} Whether `canPlayType()` answers "maybe" or "probably".
 */
export function browserCanPlay(type) {
  if (!playableTypes.has(type)) {
    playableTypes.set(type, document.createElement('audio').canPlayType(type) !== '');
  }
  return playableTypes.get(type);
}

/**
 * Tells whether a file is in a supported audio format that the browser can
 * play.
 *
 * @param {{name: (string|undefined), type: string}} file The file to check.
 * @param {function(string): boolean=} canPlay Tells whether the browser plays
 *     a MIME type. Defaults to `browserCanPlay()`.
 * @return {boolean} Whether the file can be added to the playlist.
 */
export function isAudioFile(file, canPlay = browserCanPlay) {
  const format = audioFormatOf(file);
  return format !== null && canPlay(format);
}

/**
 * Tells whether a file is audio, playable or not, as opposed to a file that
 * merely sits next to the music (a cover image, a `.cue` sheet).
 *
 * @param {{name: (string|undefined), type: string}} file The file to check.
 * @return {boolean} Whether the file looks like audio.
 */
export function looksLikeAudio(file) {
  return (
    audioFormatOf(file) !== null || UNPLAYABLE_AUDIO_EXTENSIONS.has(extensionOf(file.name ?? ''))
  );
}

/**
 * Guesses the artist and title from a file name such as
 * `Artist - Title.flac` or `01 - Artist - Title.flac`.
 *
 * @param {string} name The file name.
 * @return {{artist: string, title: string}} The artist (empty if the name
 *     has no ` - `) and the title.
 */
export function tagsFromFileName(name) {
  const base = name
    .replace(/\.[^./]+$/, '')
    // A leading track number such as "01 - " or "1. ".
    .replace(/^\d{1,3}\s*[-.]\s+/, '')
    .trim();
  const separator = base.indexOf(' - ');
  if (separator > 0) {
    return { artist: base.slice(0, separator).trim(), title: base.slice(separator + 3).trim() };
  }
  return { artist: '', title: base };
}

/**
 * Reads the title, artist and album of an audio file.
 *
 * MP3 tags come from the ID3 reader, which knows no other format. Missing
 * tags, and every tag of other formats, are guessed from the file name.
 *
 * @param {!File} file The audio file.
 * @return {!Promise<!Track>} The track. Missing tags get placeholder values.
 */
export function readTrack(file) {
  const fromName = tagsFromFileName(file.name ?? '');
  const toTrack = (tags = {}) => ({
    artist: tags.artist || fromName.artist || 'Unknown Artist',
    title: tags.title || fromName.title || 'Unknown',
    album: tags.album || '',
    // Embedded cover art is not displayed (yet): every track uses the default icon.
    picture: defaultPicture,
    file,
  });

  if (audioFormatOf(file) !== 'audio/mpeg') return Promise.resolve(toTrack());

  const key = `track-${readCount++}`;
  return new Promise((resolve) => {
    ID3.loadTags(
      key,
      () => {
        const tags = ID3.getAllTags(key);
        ID3.clearTags(key);
        resolve(toTrack(tags));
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
 * @param {!Array<string>} fileNames The file names, in playlist order, in
 *     any supported format.
 * @param {function(!Track): void} onTrack Called with each track, in order.
 * @param {!AbortSignal=} signal Stops the loading: no track is reported
 *     after it aborts.
 * @return {!Promise<void>} Resolves once every file has been tried, or
 *     the loading was stopped.
 */
export async function loadDefaultTracks(baseUrl, fileNames, onTrack, signal) {
  for (const name of fileNames) {
    if (signal?.aborted) return;
    try {
      const response = await fetch(baseUrl + encodeURIComponent(name), { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const type = audioFormatOf({ name, type: '' }) ?? '';
      const file = new File([await response.blob()], name, { type });
      const track = await readTrack(file);
      if (signal?.aborted) return;
      onTrack(track);
    } catch (error) {
      if (signal?.aborted) return;
      console.warn(`Could not load "${name}":`, error);
    }
  }
}

/**
 * Collects the audio files of a drop event, including the files inside
 * dropped folders where the browser supports it.
 *
 * @param {!DataTransfer} dataTransfer The data of the drop event.
 * @param {function(!Track): void} onTrack Called with each playable audio
 *     file found, once its tags are read.
 * @param {function(!File): void=} onUnplayable Called with each audio file
 *     the browser can't play. Files that aren't audio are skipped silently.
 */
export function readDroppedTracks(dataTransfer, onTrack, onUnplayable = () => {}) {
  const addFile = (file) => {
    if (isAudioFile(file)) {
      readTrack(file).then(onTrack);
    } else if (looksLikeAudio(file)) {
      onUnplayable(file);
    }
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
