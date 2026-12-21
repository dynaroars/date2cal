import {expect} from 'chai'
import {parseEditorCommand, plainTextToHtml, splitCommandLine} from '../src/compose/external-editor-utils.js'

describe('external-editor-utils', () => {
    it('splits the default vex + vmacs command line cleanly', () => {
        const parsed = parseEditorCommand('~/.local/bin/vex -i vmacs -- ~/.local/bin/vmacs')
        expect(parsed).to.deep.equal({
            command: '~/.local/bin/vex',
            args: ['-i', 'vmacs', '--', '~/.local/bin/vmacs'],
        })
    })

    it('handles single- and double-quoted arguments with spaces', () => {
        expect(splitCommandLine('"/path with space/editor" --title "My Mail" \'arg 2\'')).to.deep.equal([
            '/path with space/editor',
            '--title',
            'My Mail',
            'arg 2',
        ])
    })

    it('throws on unterminated quotes or empty command', () => {
        expect(() => splitCommandLine('vmacs "unterminated')).to.throw(/Unterminated quote/)
        expect(() => parseEditorCommand('   ')).to.throw(/empty/)
    })

    it('converts plain text to escaped HTML preserving line breaks', () => {
        const html = plainTextToHtml('Hi <Vu> & team,\n\nSee you at 3 PM.')
        expect(html).to.include('<body>Hi &lt;Vu&gt; &amp; team,<br>\n<br>\nSee you at 3 PM.</body>')
    })
})
