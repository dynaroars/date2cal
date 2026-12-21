// Opens the current Thunderbird compose draft in an external editor (vmacs
// by default) and syncs changes back when the editor exits.
import {getSettings} from "../settings.js";
import {parseEditorCommand, plainTextToHtml} from "../compose/external-editor-utils.js";

const activeTabs = new Set()

export async function editTabInExternalEditor(tabId) {
    if (activeTabs.has(tabId)) return
    activeTabs.add(tabId)

    try {
        await messenger.composeAction.setBadgeText({tabId, text: ''})
        await messenger.composeAction.disable(tabId)
        const settings = await getSettings()
        const {command, args} = parseEditorCommand(settings.externalEditorCommand)

        const details = await messenger.compose.getComposeDetails(tabId)
        const original = details.plainTextBody ?? ''
        const result = await messenger.externalEditor.editText(original, command, args)

        if (result.exitCode !== 0) {
            console.warn(`[date2cal] external editor exited with status ${result.exitCode}; draft unchanged`)
            return
        }
        if (!result.changed) return

        if (details.isPlainText) {
            await messenger.compose.setComposeDetails(tabId, {plainTextBody: result.text})
        } else {
            await messenger.compose.setComposeDetails(tabId, {body: plainTextToHtml(result.text)})
        }
    } catch (e) {
        console.error('[date2cal] external editor failed', e)
        try {
            await messenger.composeAction.setBadgeText({tabId, text: '!'})
            await messenger.composeAction.setTitle({tabId, title: `Edit in vmacs — ${e.message || e}`})
        } catch {
            // Ignore if tab closed.
        }
    } finally {
        activeTabs.delete(tabId)
        try {
            await messenger.composeAction.enable(tabId)
        } catch {
            // Compose tab may have been closed while the editor was open.
        }
    }
}

messenger.composeAction.onClicked.addListener((tab) => {
    if (tab?.id != null) {
        editTabInExternalEditor(tab.id)
    }
})

messenger.tabs.onCreated.addListener(async (tab) => {
    if (tab?.type !== 'messageCompose' || tab.id == null) return
    const {autoOpenExternalEditor} = await getSettings()
    if (!autoOpenExternalEditor) return
    // Give Thunderbird a moment to finish populating quoted reply/signature text.
    setTimeout(() => editTabInExternalEditor(tab.id), 200)
})
