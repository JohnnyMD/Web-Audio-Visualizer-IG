# User guide

How to use the [live demo](https://johnnymd.github.io/Web-Audio-Visualizer-IG). It works best in Chrome; see [browser support](project-report.md#supported-browsers).

![The player and the visualizer, with the controls annotated](../src/assets/controls-help.png)

## Playing music

The page starts with a default playlist and plays the first track as soon as it has downloaded. The other tracks keep loading in the background, in playlist order. If you added your own music on an earlier visit, the page starts with that instead (see below).

If the first track stays silent, click anywhere on the page or press Play. Browsers keep audio paused until you interact with the page.

### Adding your own music

Drag and drop audio files, or whole folders, anywhere on the page. A *Drag & Drop Audio Files Here* banner appears while you drag.

- MP3, FLAC, WAV, M4A/AAC, OGG and Opus files are added, as long as your browser can play them (current Chrome, Firefox and Edge play them all; older Safari versions skip OGG).
- Audio files your browser can't play, such as WMA or AIFF, are skipped, and a short message lists them. Other files in a folder, such as cover images or `.cue` sheets, are ignored.
- The title and artist come from the MP3's tags. For other formats, and MP3s without tags, they come from the file name: `Artist - Title.flac`, optionally with a leading track number (`01 - Artist - Title.flac`).
- If a file turns out to be damaged, a message says it could not be played.

Your music replaces the default playlist: the first drop removes the default tracks (and stops the ones still downloading) and plays your track. Later drops are added at the end.

Your music is kept in this browser, so it is still there when you come back. It stays until you remove it: each track you remove with `×` is forgotten too, and once you have removed them all, the next visit starts with the default playlist again. To go back to the default playlist at once, open the playlist and press *Default playlist* at its top; this forgets all your saved tracks. The music is stored for this browser and profile only, isn't uploaded anywhere and doesn't follow you to other devices. Private windows forget it when they close; if the browser can't store it at all (or runs out of space), a message says so and the tracks still play until you leave the page.

Dropped files load much faster than the default tracks, because they are read from your computer instead of being downloaded.

### The player bar

| Control | What it does |
| --- | --- |
| Waveform | Shows the whole track. Click or tap it to jump to that point; `←` and `→` move 5 seconds back or forward. |
| Previous / Next | The track before or after the current one, wrapping around the playlist. In shuffle mode, Previous goes back to the track played before, and Next picks a random one. |
| Play, Pause, Stop | Pause also resumes (also the `Space` key). |
| Shuffle | Plays the tracks in random order. |
| Repeat | Cycles *Repeat Off* → *Repeat All* → *Repeat Current* (marked with a small 1). With repeat off, playback stops after the last track. |
| Fullscreen | Shows the whole page, visualization and player, on the full screen; press it again or `Esc` to leave (also the `F` key). It works before any track has loaded. Browsers without fullscreen, such as Safari on iPhone, don't show it. |
| Track title | Shows or hides the playlist (also the `P` key). |

In the playlist, click a track to play it, or its `×` to remove it. Removing the track that is playing starts the next one. With your own music loaded, *Default playlist* at the top of the playlist brings back the default tracks.

On a phone the player bar sits under the track title, with larger buttons. Adding your own music needs drag and drop, so it only works on a computer.

## Moving the camera

Use the mouse, the touchpad or a touchscreen:

- drag to orbit around the sphere,
- scroll or pinch to zoom (try zooming in),
- right-drag (or a two-finger drag) to pan.

You can zoom all the way into the center of the sphere and look around from there. Zooming out stops at the edge of the particle-free space around the sphere. The `ZOOM-OUT switch ON/OFF` button in the control panel lifts that limit so you can see the scene from far away; press it again to bring the camera back.

## The control panel

Click *Open Controls* at the top right. Every change shows up immediately.

| Folder | Control | What it does |
| --- | --- | --- |
| | SET DEFAULT | Applies the *BasicPreset* values and moves the camera back to its starting point. |
| Audio | Smoothness | How much each frame of frequency data is averaged with the previous ones (0 = no averaging). |
| | PeaksThresholdUpdate | Each bar's height is the current level of its frequency relative to a remembered peak. This sets how easily the peak jumps up to the current level. |
| | PeaksDecreasingRate | How fast the peak falls back when it doesn't jump (1 = never). |
| | Change Audio Volume | Playback volume. |
| Colors and Light | Change Wave Lines Colors (Random) | Picks a random color for the wave lines (also the `1` key). |
| | Wave Color | Picks the wave line color. |
| | Bounce Speed | How far the pole spheres' stripes and lights move with the audio level. |
| | North / South Light Color, Intensity | The point lights inside the two pole spheres, which light the bars. |
| | Set Side Rendering (Material) | Which faces of the pole spheres are drawn: front, back or both. |
| Cubes/Bars | cubeScale_L, cubeScale_l | Size of the bars across their two other sides. |
| | cubeScale_h | Base height of the bars; the music adds to it. |
| | ZOOM-OUT switch ON/OFF | See [Moving the camera](#moving-the-camera). |

The [technical details](technical-details.md#the-web-audio-api) explain the peak settings precisely.

### Presets

The row at the top of the panel switches between presets, and saves the current values as a new one. If you find a setup you like, save it, or take a screenshot.

| Preset | Values |
| --- | --- |
| Default | The look the page starts with. |
| BasicPreset | Neutral bar sizes and a peak level that follows the music closely. SET DEFAULT applies these values. |
| RockPreset | The same as *Default*, but keeps the current wave color. |
| RocketPreset, Rocket_2_Preset | *BasicPreset* with a very low peak threshold, so the bars shoot far out of the sphere. *Rocket_2* also changes the bar sizes. |

*RocketPreset* was found by chance while playing with the controls. Try the presets while music is playing.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play or pause. |
| `←` / `→` | Move 5 seconds back or forward in the track. |
| `P` | Show or hide the playlist. |
| `Esc` | Close the playlist and the control panel. In fullscreen, the first `Esc` leaves fullscreen instead (the browser handles it); press it again to close them. |
| `1` | Random wave line color. |
| `F` | Enter or leave fullscreen. `Esc` also leaves it. |

Shortcuts are ignored while you type in a text field, and when you hold `Ctrl`, `Alt` or `Cmd`, so browser shortcuts such as `Cmd+1` keep working.

### Media keys

The keyboard's media keys (Play/Pause, Previous, Next), headphone buttons and your system's media controls (the macOS *Now Playing* menu, the Windows media overlay, the lock screen on phones) control the player too, also while you are in another tab or app. They show the current track's title and artist. Previous and Next follow the playlist like the buttons, including shuffle, and the playlist keeps going from one track to the next while the page is in the background.

The media keys start working once you have clicked or pressed a key on the page: browsers keep sound off until then. If another app or tab played music more recently, the system may send the keys there; press Play on the page to take them back.

### Using the player without a mouse

`Tab` moves through the player buttons, the track title and, while the playlist is open, its tracks and their `×` buttons. `Enter` or `Space` presses the focused control: the track title opens the playlist, and a track starts playing. When a control has the focus, `Space` presses it instead of playing or pausing.

The buttons have labels for screen readers, and Shuffle, Repeat and Fullscreen announce their state.

## Reduced motion

If your system asks apps to reduce motion (for example *Reduce motion* on macOS or iOS, or *Show animations* turned off on Windows), the sphere and the particles stop their slow turning, and the playlist opens without sliding. The bars, wave lines and pole spheres still follow the music.

## Other things on the page

- The performance monitor at the top left shows frames per second. Click it to switch to milliseconds per frame or memory use.
- The help icon opens a page with the annotated screenshot above.
- If something goes wrong, reload the page.
