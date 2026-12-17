// Mount Hood's elevation, from the US Geological Survey's 3D Elevation Program (public domain).
// The file is 2048 x 2048 heights in metres over 28 km, centred on the summit, north up (UTM 10N).
// It is about 17 MB, so it stays out of git; `npm run scenery:data` downloads it.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const DEM_FILE = join(import.meta.dirname, 'data', 'hood-dem.tif');
const URL_3DEP =
  'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage' +
  '?bbox=588113,5011270,616113,5039270&bboxSR=26910&imageSR=26910&size=2048,2048' +
  '&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&compression=None&f=image';

/** Reads the one kind of TIFF we ask for: uncompressed 32-bit floats, in strips or tiles. */
export function readDem(file = DEM_FILE) {
  if (!existsSync(file)) throw new Error('No elevation data yet. Run: npm run scenery:data');
  const b = readFileSync(file);
  const dir = b.readUInt32LE(4);
  const tag = {};
  for (let i = 0; i < b.readUInt16LE(dir); i++) {
    const e = dir + 2 + i * 12;
    const type = b.readUInt16LE(e + 2);
    const count = b.readUInt32LE(e + 4);
    const size = { 3: 2, 4: 4 }[type];
    if (!size) continue;
    const at = size * count <= 4 ? e + 8 : b.readUInt32LE(e + 8);
    tag[b.readUInt16LE(e)] = Array.from({ length: count }, (_, k) =>
      size === 2 ? b.readUInt16LE(at + k * 2) : b.readUInt32LE(at + k * 4),
    );
  }
  const [w] = tag[256];
  const [h] = tag[257];
  const tw = tag[322]?.[0] ?? w;
  const th = tag[323]?.[0] ?? tag[278][0];
  const blocks = tag[324] ?? tag[273];
  const out = new Float32Array(w * h);
  const across = Math.ceil(w / tw);
  blocks.forEach((offset, k) => {
    const x0 = (k % across) * tw;
    const y0 = Math.floor(k / across) * th;
    for (let y = 0; y < th && y0 + y < h; y++)
      for (let x = 0; x < tw && x0 + x < w; x++)
        out[(y0 + y) * w + x0 + x] = b.readFloatLE(offset + (y * tw + x) * 4);
  });
  return { w, h, data: out };
}

if (process.argv[1] === import.meta.filename) {
  const res = await fetch(URL_3DEP);
  if (!res.ok) throw new Error(`USGS answered ${res.status}`);
  mkdirSync(dirname(DEM_FILE), { recursive: true });
  writeFileSync(DEM_FILE, Buffer.from(await res.arrayBuffer()));
  console.log(`Saved ${DEM_FILE}`);
}
