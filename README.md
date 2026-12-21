<img src="images/icon.png" alt="Date2Cal logo" width="96" height="96">

# Date2Cal — Thunderbird add-on

Detects dates and times in an email and turns them into calendar events with
one click, the way macOS Mail does. Click a highlighted date inline, use the
calendar button in the message toolbar for a ranked list of everything
detected, or select any text and right-click "Create event from selection" —
every path opens Thunderbird's own New Event dialog, prefilled but never
saved silently.

It also recognizes recurring events ("every Monday", "weekly", "daily until
Dec 1") and video-call links (Zoom/Teams/Meet/Webex), and has an options page
for the default calendar, default event length, date order (MDY/DMY), and
whether a bare hour like "at 4" means 4 PM.

## Install or update on Linux

Close Thunderbird and run `./install.sh` from this directory.
The script builds Date2Cal, starts Thunderbird headlessly, installs and enables the add-on, and closes Thunderbird.
It requires Node.js, npm, Python 3.9+, jq, and zip.
It detects native and Flatpak profiles and lists the choices if you have several.
To choose a profile, run `./install.sh /path/to/profile`.

Date2Cal sets no minimum or maximum Thunderbird version.
It needs Manifest V3 and uses Thunderbird’s internal calendar APIs, which can change between releases.

[![Screenshot 1](images/screenshots/screenshot-1.png)](images/screenshots/screenshot-1.png)
[![Screenshot 2](images/screenshots/screenshot-2.png)](images/screenshots/screenshot-2.png)

[Watch the screencast](images/screenshots/screencast.mp4)

Licensed under MPL-2.0 — see `LICENCE`. See `BUILD.md` for build and install
instructions, and `ARCHITECTURE.md` for how the detection engine and
Experiment API bridge fit together.
