import { describe, expect, it } from 'vitest';
import { recordFromTrack, trackFromRecord } from './track-store.js';

describe('track records', () => {
  const file = { name: 'Artist - Title.flac', type: 'audio/flac' };
  const track = { file, title: 'Title', artist: 'Artist', album: 'Album', picture: 'icon.png' };

  it('recordFromTrack() keeps the file and tags, not the picture', () => {
    expect(recordFromTrack(track)).toEqual({
      file,
      title: 'Title',
      artist: 'Artist',
      album: 'Album',
    });
  });

  it('trackFromRecord() restores the track with the given picture', () => {
    const record = { ...recordFromTrack(track), id: 7 };
    expect(trackFromRecord(record, 'new-icon.png')).toEqual({ ...track, picture: 'new-icon.png' });
  });
});
