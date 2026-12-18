// Zwift workout file (.zwo) for a structured bike session, plus a tiny zip writer.
// The artifact's download feature only accepts some file types and .zwo is not one of them,
// so there the .zwo goes inside a .zip. Needs workouts.js first.
(function () {
  const WO = window.WO;
  const x = s => String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
  const r2 = n => (Math.round(n * 100) / 100).toFixed(2);
  const pct = watts => r2(watts / WO.FTP); // Zwift wants power as a fraction of FTP

  // Returns the .zwo text, or null when the session is not a structured bike session.
  function zwo(item) {
    const f = WO.sessionInfo(item);
    if (item.sport !== 'bike' || !f.structure) return null;
    const p = f.structure, sec = m => m * 60;
    const blocks = p.kind === 'steady'
      ? `    <SteadyState Duration="${sec(p.min)}" Power="${pct(157)}"/>` // Zone 2, the middle of 140-175 W
      : `    <Warmup Duration="${sec(p.warm)}" PowerLow="0.50" PowerHigh="${pct(157)}"/>
    <IntervalsT Repeat="${p.reps}" OnDuration="${sec(p.work)}" OffDuration="${sec(p.rest)}" OnPower="${pct(200)}" OffPower="0.55"/>
    <Cooldown Duration="${sec(p.cool)}" PowerLow="${pct(157)}" PowerHigh="0.45"/>`;
    return `<?xml version="1.0" encoding="UTF-8"?>
<workout_file>
  <author>Fitness tracker</author>
  <name>${x(item.title)}</name>
  <description>${x(f.note)}${p.tip ? ' ' + x(p.tip) : ''} Power is shown as a percent of FTP, so Zwift scales it to your FTP. Sample numbers from the Fitness tracker mock-up, check them before you ride.</description>
  <sportType>bike</sportType>
  <tags/>
  <workout>
${blocks}
  </workout>
</workout_file>
`;
  }
  const fileName = item => `${item.title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'workout'}-${item.date}`;

  // Smallest possible zip: files stored without compression.
  const TABLE = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t.push(c >>> 0); } return t; })();
  const crc32 = bytes => { let c = 0xFFFFFFFF; for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) { // [{ name, data: Uint8Array }] -> Blob
    const enc = new TextEncoder(), parts = [], central = [];
    let offset = 0;
    for (const f of files) {
      const name = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
      const local = new DataView(new ArrayBuffer(30)), cd = new DataView(new ArrayBuffer(46));
      [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, 0, 2], [12, 0x21, 2], [14, crc, 4], [18, size, 4], [22, size, 4], [26, name.length, 2], [28, 0, 2]]
        .forEach(([o, v, n]) => n === 4 ? local.setUint32(o, v, true) : local.setUint16(o, v, true));
      [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, 0, 2], [14, 0x21, 2], [16, crc, 4], [20, size, 4], [24, size, 4], [28, name.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, offset, 4]]
        .forEach(([o, v, n]) => n === 4 ? cd.setUint32(o, v, true) : cd.setUint16(o, v, true));
      parts.push(local, name, f.data); central.push(cd, name);
      offset += 30 + name.length + size;
    }
    const centralSize = central.reduce((s, p) => s + (p.byteLength || p.length), 0), end = new DataView(new ArrayBuffer(22));
    [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, centralSize, 4], [16, offset, 4]].forEach(([o, v, n]) => n === 4 ? end.setUint32(o, v, true) : end.setUint16(o, v, true));
    return new Blob([...parts, ...central, end], { type: 'application/zip' });
  }

  WO.zwo = zwo; WO.zwoName = fileName; WO.zip = zip;
})();
