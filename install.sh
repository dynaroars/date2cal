#!/usr/bin/env bash
set -euo pipefail

if [[ ${1:-} == --help ]]; then
    echo "Usage: $0 [thunderbird-profile-directory]"
    exit 0
fi

if (( $# > 1 )); then
    echo "Expected one Thunderbird profile directory." >&2
    exit 1
elif (( $# )); then
    profile=$(realpath "$1")
else
    shopt -s nullglob
    profiles=("$HOME"/{.thunderbird,.config/thunderbird,.var/app/org.mozilla.thunderbird/.thunderbird,snap/thunderbird/common/.thunderbird}/*/prefs.js)
    if (( ${#profiles[@]} != 1 )); then
        echo "Specify a profile with $0 /path/to/profile. Found ${#profiles[@]} profiles." >&2
        printf '%s\n' "${profiles[@]%/prefs.js}" >&2
        exit 1
    fi
    profile=${profiles[0]%/prefs.js}
fi
[[ -f "$profile/prefs.js" ]] || { echo "Invalid Thunderbird profile: $profile" >&2; exit 1; }

cd "$(dirname "$0")"
if [[ ! -x node_modules/.bin/esbuild || ! -d node_modules/chrono-node ]]; then
    npm ci --omit=dev --ignore-scripts --no-audit --no-fund
fi
if ! build_log=$(npm run build --silent 2>&1); then
    echo "$build_log" >&2
    exit 1
fi
exec python3 scripts/install.py "$profile"
