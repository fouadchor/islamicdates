// RFC 5545 TEXT values and 75-octet lines (including folded whitespace).
const escapeText = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[;,]/g, '\\$&');
function fold(line: string) {
  let used = 0, output = '';
  const encoder = new TextEncoder();
  for (const c of line) {
    const n = encoder.encode(c).length;
    if (used + n > 75) { output += '\r\n '; used = 1; }
    output += c;
    used += n;
  }
  return output;
}

export function calendarFile(events: { uid: string; title: string; description: string; start: string; end: string }[], now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//islamicdates.org//Hijri Calendar//EN', 'CALSCALE:GREGORIAN',
    ...events.flatMap(e => [
      'BEGIN:VEVENT', 'UID:' + e.uid + '@islamicdates.org', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + e.start, 'DTEND;VALUE=DATE:' + e.end,
      'SUMMARY:' + escapeText(e.title), 'DESCRIPTION:' + escapeText(e.description),
      'TRANSP:TRANSPARENT', 'END:VEVENT',
    ]),
    'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}
