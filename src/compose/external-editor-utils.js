// Pure helpers for the external-editor compose integration.
// Kept free of browser/messenger globals so they are directly unit-testable.

/**
 * Splits a shell-like command string into [command, ...args], supporting
 * single quotes, double quotes, and backslash escapes.
 */
export function splitCommandLine(input) {
    const tokens = []
    let current = ''
    let quote = null
    let hasToken = false

    for (let i = 0; i < input.length; i++) {
        const ch = input[i]

        if (quote === "'") {
            if (ch === "'") {
                quote = null
            } else {
                current += ch
            }
            continue
        }

        if (quote === '"') {
            if (ch === '"') {
                quote = null
            } else if (ch === '\\' && i + 1 < input.length && (input[i + 1] === '"' || input[i + 1] === '\\')) {
                current += input[++i]
            } else {
                current += ch
            }
            continue
        }

        if (ch === '\\' && i + 1 < input.length) {
            current += input[++i]
            hasToken = true
            continue
        }

        if (ch === "'" || ch === '"') {
            quote = ch
            hasToken = true
            continue
        }

        if (/\s/.test(ch)) {
            if (hasToken) {
                tokens.push(current)
                current = ''
                hasToken = false
            }
            continue
        }

        current += ch
        hasToken = true
    }

    if (quote !== null) {
        throw new Error('Unterminated quote in external editor command')
    }
    if (hasToken) {
        tokens.push(current)
    }
    return tokens
}

/**
 * Parses a command string into {command, args}.
 */
export function parseEditorCommand(commandLine) {
    const tokens = splitCommandLine((commandLine || '').trim())
    if (tokens.length === 0) {
        throw new Error('External editor command is empty')
    }
    return {command: tokens[0], args: tokens.slice(1)}
}

function escapeHtml(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
}

/**
 * Converts edited plain text into a minimal HTML document for HTML compose
 * windows, preserving line breaks without injecting styling.
 */
export function plainTextToHtml(text) {
    const normalized = text.replace(/\r\n?/g, '\n')
    const escaped = escapeHtml(normalized).replace(/\n/g, '<br>\n')
    return `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${escaped}</body></html>`
}
