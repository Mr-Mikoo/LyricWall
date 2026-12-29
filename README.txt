LYRICWALL - live lyrics as your Windows wallpaper

START
1. Right-click the zip > Extract All, and keep the folder somewhere permanent.
2. Open LyricWall.exe. It isn't code-signed, so Windows may say "Windows protected
   your PC": choose More info > Run anyway.
3. Play a song in Spotify (app or browser), YouTube or YouTube Music.
   Your normal wallpaper returns about 30 seconds after the music stops.

SETTINGS
The LyricWall window opens when you start the app. Closing it keeps the
wallpaper running; click the icon near the clock to open it again.
  Looks (94)     Click a picture to always use that look, or "Match the song".
                 "In mix" decides which looks Match the song may choose.
  Listening      LyricWall hears the song and does the timing for you, works out
                 which song an unofficial upload is, and writes the words down
                 itself when nobody has. Needs one download:
                   Sharp (640 MB) understands more; Light (210 MB) is for
                   slower PCs. It usually takes up to half a minute of singing.
                 Self-written words appear a few seconds late the first time and
                 can contain mistakes. Next time that song is on, they're in time.
  Car            Picks which car drives in the "Cars" looks, its paint and its
                 direction. The cars are drawings made for LyricWall. For a real
                 photo, press Find and copy a picture taken from the side.
  Anime girl     Picks who stands beside the lyrics in the "Anime girls" looks.
                 For a character from a show: choose a name, press Find, and copy
                 pictures in your browser (Copy image). They're added by
                 themselves for the next 5 minutes; Paste works any time. "File" adds saved ones. PNGs
                 with a see-through background look best; plain backgrounds are
                 removed for you.
  Timing         Still there if you ever need it. "This song" moves the lyrics
                 for that one song, and LyricWall remembers it.
  Flashes        Turn off "Flashes on new lines" if you're sensitive to them.

UPDATING
Extract the new zip to a new folder and open LyricWall.exe there. It closes the
old version by itself, and you can delete the old folder. Your settings are kept.
The version is shown at the top of the LyricWall window.

PRIVACY
Song title, artist, album and length are sent to lrclib.net to find lyrics.
With "YouTube and browser videos" on, that includes the titles of other videos
under 15 minutes that you play in a browser. Turn it off to stop that.
Sound is only analysed on your PC. The last 40 seconds are kept in memory and
never saved or sent. With Listening on, the words that were understood are saved
in %LOCALAPPDATA%\LyricWall. The speech model is downloaded from github.com.

IF SOMETHING GOES WRONG
Listening says "Windows blocked the listening part": Smart App Control doesn't
allow its files. Everything else keeps working without it.
Look in %LOCALAPPDATA%\LyricWall\log.txt
To remove: turn off Start with Windows, Quit, delete this folder and
%LOCALAPPDATA%\LyricWall.
