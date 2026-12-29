# LyricWall

Live lyrics on your Windows desktop, behind the icons, while Spotify or YouTube plays. The look, colours and movement follow the song.

![Car looks](docs/cars.jpg)

## What it does

- **Works with** the Spotify app, and Spotify, YouTube and YouTube Music in a browser.
- **94 looks**: anime scenes, cars, block worlds, neon, manga, posters and more. "Match the song" picks one by energy, lyrics and cover colours.
- **Optional listening**: a speech model on your own PC lines the lyrics up with what's being sung, works out which song an unofficial upload is, and writes the words down when nobody has.
- **Your own pictures**: put a character or a car from your own files or clipboard into the looks.

| Characters | Settings |
| --- | --- |
| ![Character looks](docs/characters.jpg) | ![Settings window](docs/settings.jpg) |

## Install

You need 64-bit Windows 10 or 11.

1. Download the `LyricWall` zip from [Releases](https://github.com/Mr-Mikoo/LyricWall/releases/latest) (not "Source code") and choose **Extract All**.
2. Open `LyricWall.exe` in the extracted folder.
3. Play a song.

LyricWall isn't code-signed. Windows may say "Windows protected your PC", and Smart App Control can block it completely. If you'd rather not trust a download, build it yourself.

`README.txt` in the zip explains the settings.

## Known limits

- LyricWall is young and hasn't been tested widely. Reports are welcome.
- Listening doesn't manage every song. In a test with the light model on 16 songs, 3 never got in sync. Words it writes down itself contain mistakes.
- The cars are simplified drawings.

## Privacy

- Title, artist, album and length of what you play go to [lrclib.net](https://lrclib.net) to find lyrics. With "YouTube and browser videos" on, that includes the titles of other browser videos under 15 minutes.
- Sound is analysed on your PC and never saved or sent.
- There are no accounts, ads or tracking.
- Listening downloads its model from GitHub once, only if you turn it on.
- "Find" opens a Google image search in your browser.

## Build

You need the .NET 8 SDK or newer.

```bash
./pack.sh
```

This makes the zip in `dist/`. On Windows, run it from Git Bash. The tests:

```bash
dotnet build tests -c Release && tests/bin/Release/net48/Tests.exe
```

The Windows part is in `app/*.cs`. The looks are web pages in `app/web`: open `index.html?demo` through a local web server to see them without Windows.

## Licence

The code is under the [GNU GPL v3](LICENSE). Fonts, characters and libraries keep their own licences, see [CREDITS.txt](CREDITS.txt) and [LIBRARY-LICENSES.txt](LIBRARY-LICENSES.txt).

Lyrics belong to their owners and aren't part of this project. LyricWall isn't connected to Spotify, YouTube, Mojang, any car maker or any other brand mentioned.
