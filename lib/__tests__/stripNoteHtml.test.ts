import { stripNoteHtml } from '@/lib/stripNoteHtml';

describe('stripNoteHtml', () => {
  it('removes a tag and keeps its inner text', () => {
    expect(stripNoteHtml('Jedz <b>dużo</b> węgli')).toBe('Jedz dużo węgli');
  });

  it('keeps the text of tags with attributes and nested tags', () => {
    expect(
      stripNoteHtml('<span style="color: red">Uwaga: <i>nie</i> pij</span>'),
    ).toBe('Uwaga: nie pij');
  });

  it('turns <br> in any form into a line break', () => {
    expect(stripNoteHtml('Rano<br>Wieczór<br/>Noc<BR />Koniec')).toBe(
      'Rano\nWieczór\nNoc\nKoniec',
    );
  });

  it('turns <p> and </p> into line breaks', () => {
    expect(stripNoteHtml('<p>Pierwszy</p><p class="x">Drugi</p>')).toBe(
      '\nPierwszy\n\nDrugi\n',
    );
  });

  it.each(['<p ', '<b '])(
    'stays fast on a long run of unclosed %s tags',
    unclosed => {
      const text = unclosed.repeat(50_000);
      const start = performance.now();

      expect(stripNoteHtml(text)).toBe(text);
      expect(performance.now() - start).toBeLessThan(1_000);
    },
  );

  it('leaves plain Markdown unchanged, autolinks like <https://…> included', () => {
    const markdown = [
      '## 🍝 Odżywianie treningowe',
      '',
      '- **60–90 g** węgli na godzinę',
      '- _co 20 min_ żel, HR < 150 > Z1',
      '',
      '> Pij regularnie',
      '',
      '---',
      '',
      'Więcej: <https://intervals.icu> i [link](https://example.com)',
      '![wykres](https://example.com/a.png)',
    ].join('\n');

    expect(stripNoteHtml(markdown)).toBe(markdown);
  });
});
