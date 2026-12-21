"""Install the local XPI through Thunderbird's Marionette add-on manager."""
import base64
import fcntl
import json
from pathlib import Path
import socket
import subprocess
import sys
import time


def install(port, profile):
    with socket.create_connection(("127.0.0.1", port), timeout=30) as conn, conn.makefile("rb") as stream:
        # Marionette frames each JSON message with its byte length.
        def receive():
            size = b""
            while (byte := stream.read(1)) != b":":
                if not byte.isdigit() or len(size) >= 9:
                    sys.exit("Invalid response from Thunderbird")
                size += byte
            return json.loads(stream.read(int(size)))

        def command(name, **params):
            data = json.dumps([0, 1, name, params]).encode()
            conn.sendall(str(len(data)).encode() + b":" + data)
            _, _, error, result = receive()
            if error:
                sys.exit(error["message"])
            return result

        receive()
        caps = command("WebDriver:NewSession", capabilities={})["capabilities"]
        if caps["browserName"] != "thunderbird" or Path(caps["moz:profile"]) != profile:
            sys.exit("Unexpected Thunderbird session")
        try:
            xpi = base64.b64encode(Path("zip/date2cal.xpi").read_bytes()).decode()
            return command("Addon:Install", addon=xpi, temporary=False)["value"]
        finally:
            command("Marionette:Quit", flags=["eAttemptQuit"])


profile = Path(sys.argv[1]).resolve()
with (profile / ".parentlock").open("a") as lock:
    try:
        fcntl.lockf(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        sys.exit("Close Thunderbird before installing Date2Cal.")

launcher = ["thunderbird"]
if profile.is_relative_to(Path.home() / ".var/app/org.mozilla.thunderbird"):
    launcher = ["flatpak", "run", "org.mozilla.thunderbird"]


def run_installer():
    port_file = profile / "MarionetteActivePort"
    previous = port_file.stat().st_mtime_ns if port_file.exists() else None
    with subprocess.Popen([*launcher, "-headless", "-no-remote", "-profile",
                           str(profile), "-marionette"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as app:
        try:
            for _ in range(300):
                if app.poll() is not None:
                    sys.exit("Thunderbird exited before installation. Check the profile and close Thunderbird.")
                if port_file.exists() and port_file.stat().st_mtime_ns != previous:
                    addon_id = install(int(port_file.read_text()), profile)
                    break
                time.sleep(0.1)
            else:
                sys.exit("Timed out waiting for Thunderbird.")
            app.wait(timeout=30)
        finally:
            if app.poll() is None:
                app.terminate()
    return addon_id


version = json.loads(Path("manifest.json").read_text())["version"]
print(f"Installing Date2Cal in {profile}", flush=True)
for attempt in range(2):
    addon_id = run_installer()
    addons = json.loads((profile / "extensions.json").read_text())["addons"]
    addon = next((a for a in addons if a["id"] == addon_id), None)
    if not addon or addon["version"] != version:
        sys.exit("Thunderbird did not install the expected Date2Cal version.")
    if addon["active"]:
        print(f"Installed and enabled Date2Cal {version}.")
        break
    # Thunderbird preserves the disabled state on upgrade. Reinstalling
    # the same version enables it without changing the user's settings.
    if attempt or not addon["userDisabled"] or addon["appDisabled"]:
        sys.exit("Thunderbird did not activate Date2Cal.")
