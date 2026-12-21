/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

var { ExtensionCommon: { ExtensionAPI } } = ChromeUtils.importESModule(
  "resource://gre/modules/ExtensionCommon.sys.mjs"
);
var { ExtensionUtils: { ExtensionError } } = ChromeUtils.importESModule(
  "resource://gre/modules/ExtensionUtils.sys.mjs"
);
var { Subprocess } = ChromeUtils.importESModule(
  "resource://gre/modules/Subprocess.sys.mjs"
);

function expandHome(value, homeDir) {
  if (value === "~") return homeDir;
  if (value.startsWith("~/")) {
    return PathUtils.join(homeDir, ...value.slice(2).split("/").filter(Boolean));
  }
  return value;
}

this.external_editor = class extends ExtensionAPI {
  getAPI() {
    return {
      externalEditor: {
        async editText(text, command, args) {
          const homeDir = Services.dirsvc.get("Home", Ci.nsIFile).path;
          const expandedCmd = expandHome(command, homeDir);
          let resolvedCommand = expandedCmd;
          if (!expandedCmd.includes("/")) {
            try {
              resolvedCommand = await Subprocess.pathSearch(expandedCmd);
            } catch {
              throw new ExtensionError(`External editor command not found in PATH: ${expandedCmd}`);
            }
          }

          const uuid = Services.uuid.generateUUID().toString().replace(/[{}]/g, "");
          const filePath = PathUtils.join(PathUtils.tempDir, `date2cal-compose-${uuid}.txt`);

          await IOUtils.writeUTF8(filePath, text);
          try {
            await IOUtils.setPermissions(filePath, 0o600);
          } catch {
            // Best-effort on platforms where POSIX permissions do not apply.
          }

          let hasPlaceholder = false;
          const finalArgs = args.map(arg => {
            if (arg === "{file}") {
              hasPlaceholder = true;
              return filePath;
            }
            return expandHome(arg, homeDir);
          });
          if (!hasPlaceholder) {
            finalArgs.push(filePath);
          }

          try {
            const proc = await Subprocess.call({
              command: resolvedCommand,
              arguments: finalArgs,
              environmentAppend: true,
            });
            const { exitCode } = await proc.wait();
            const updated = await IOUtils.readUTF8(filePath);
            return {
              text: updated,
              changed: updated !== text,
              exitCode,
            };
          } catch (e) {
            throw new ExtensionError(`Failed to run external editor (${resolvedCommand}): ${e.message || e}`);
          } finally {
            await IOUtils.remove(filePath, { ignoreAbsent: true });
          }
        },
      },
    };
  }
};
