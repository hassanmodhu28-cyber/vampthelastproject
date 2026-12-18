import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const outDir = new URL('../public/icons/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const palette = {
  paper: '#f6e8e6',
  paperShade: '#ead9d8',
  red: '#cb3932',
  navy: '#142d61',
  navyDeep: '#0d2047',
  blue: '#536c9b',
  blueLight: '#8091b7',
  white: '#fff9f7',
};

function rgba(hex) {
  return [1, 3, 5].map((index) => Number.parseInt(hex.slice(index, index + 2), 16)).concat(255);
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([name, data]);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

function renderIcon(size) {
  const pixels = Buffer.alloc(size * size * 4);
  const scale = size / 512;
  const colors = Object.fromEntries(Object.entries(palette).map(([key, value]) => [key, rgba(value)]));
  const pixel = (x, y, color) => {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= size || py >= size) return;
    const offset = (py * size + px) * 4;
    pixels[offset] = color[0];
    pixels[offset + 1] = color[1];
    pixels[offset + 2] = color[2];
    pixels[offset + 3] = 255;
  };
  const scaled = (points) => points.map(([x, y]) => [x * scale, y * scale]);
  const polygon = (points, color) => {
    const vertices = scaled(points);
    const minY = Math.max(0, Math.floor(Math.min(...vertices.map((point) => point[1]))));
    const maxY = Math.min(size - 1, Math.ceil(Math.max(...vertices.map((point) => point[1]))));
    for (let y = minY; y <= maxY; y += 1) {
      const intersections = [];
      for (let i = 0; i < vertices.length; i += 1) {
        const [x1, y1] = vertices[i];
        const [x2, y2] = vertices[(i + 1) % vertices.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) intersections.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
      }
      intersections.sort((a, b) => a - b);
      for (let i = 0; i < intersections.length; i += 2) {
        const start = Math.max(0, Math.ceil(intersections[i]));
        const end = Math.min(size - 1, Math.floor(intersections[i + 1] ?? intersections[i]));
        for (let x = start; x <= end; x += 1) pixel(x, y, color);
      }
    }
  };
  const line = (from, to, color, thickness = 3) => {
    const x1 = from[0] * scale;
    const y1 = from[1] * scale;
    const x2 = to[0] * scale;
    const y2 = to[1] * scale;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.3));
    const radius = Math.max(0.6, thickness * scale / 2);
    for (let step = 0; step <= steps; step += 1) {
      const x = x1 + dx * step / steps;
      const y = y1 + dy * step / steps;
      for (let oy = -radius; oy <= radius; oy += 1) {
        for (let ox = -radius; ox <= radius; ox += 1) {
          if (ox * ox + oy * oy <= radius * radius) pixel(x + ox, y + oy, color);
        }
      }
    }
  };
  const circle = (cx, cy, radius, color) => {
    const centerX = cx * scale;
    const centerY = cy * scale;
    const scaledRadius = radius * scale;
    for (let y = Math.floor(centerY - scaledRadius); y <= Math.ceil(centerY + scaledRadius); y += 1) {
      for (let x = Math.floor(centerX - scaledRadius); x <= Math.ceil(centerX + scaledRadius); x += 1) {
        if ((x - centerX) ** 2 + (y - centerY) ** 2 <= scaledRadius ** 2) pixel(x, y, color);
      }
    }
  };
  const inside = (x, y, points) => {
    let result = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
      const [xi, yi] = points[i];
      const [xj, yj] = points[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) result = !result;
    }
    return result;
  };
  const hatch = (points) => {
    const vertices = scaled(points);
    const bounds = vertices.reduce((box, [x, y]) => ({ minX: Math.min(box.minX, x), minY: Math.min(box.minY, y), maxX: Math.max(box.maxX, x), maxY: Math.max(box.maxY, y) }), { minX: size, minY: size, maxX: 0, maxY: 0 });
    const gap = Math.max(5, Math.round(size * 0.025));
    for (let offset = -size; offset < size * 2; offset += gap) {
      for (let x = Math.max(0, Math.floor(bounds.minX)); x <= Math.min(size - 1, Math.ceil(bounds.maxX)); x += 2) {
        const y = x + offset;
        if (y >= bounds.minY && y <= bounds.maxY && inside(x / scale, y / scale, points)) pixel(x, y, colors.blueLight);
        const yOther = -x + offset;
        if (yOther >= bounds.minY && yOther <= bounds.maxY && inside(x / scale, yOther / scale, points)) pixel(x, yOther, colors.blueLight);
      }
    }
  };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) pixel(x, y, colors.paper);
  }
  for (let y = Math.round(8 * scale); y < size; y += Math.max(4, Math.round(16 * scale))) {
    for (let x = Math.round(7 * scale); x < size; x += Math.max(4, Math.round(16 * scale))) pixel(x, y, colors.paperShade);
  }

  polygon([[312, 37], [366, 37], [359, 226], [327, 226]], colors.red);
  polygon([[384, 37], [438, 37], [427, 245], [396, 245]], colors.red);
  polygon([[317, 272], [371, 272], [365, 462], [333, 462]], colors.red);
  polygon([[388, 272], [444, 272], [432, 462], [401, 462]], colors.red);

  const arms = [
    [[35, 83], [144, 94], [250, 216], [221, 247], [127, 131], [68, 124]],
    [[262, 216], [355, 92], [477, 75], [335, 246], [305, 218], [388, 126], [365, 130]],
    [[127, 263], [221, 240], [250, 275], [145, 403], [34, 432], [171, 270], [84, 299]],
    [[262, 273], [291, 239], [478, 433], [352, 410], [305, 354], [376, 386]],
  ];
  for (const arm of arms) {
    polygon(arm, colors.navy);
    hatch(arm);
    for (let index = 0; index < arm.length; index += 1) line(arm[index], arm[(index + 1) % arm.length], colors.navyDeep, 5);
  }

  const leftWing = [[251, 248], [221, 220], [177, 197], [130, 204], [149, 229], [108, 249], [161, 248], [187, 273], [230, 270]];
  const rightWing = leftWing.map(([x, y]) => [512 - x, y]);
  polygon(leftWing, colors.navyDeep);
  polygon(rightWing, colors.navyDeep);
  for (const wing of [leftWing, rightWing]) {
    for (let index = 0; index < wing.length; index += 1) line(wing[index], wing[(index + 1) % wing.length], colors.blueLight, 2.5);
  }
  polygon([[229, 226], [211, 187], [239, 211], [256, 206], [273, 211], [301, 187], [283, 226], [294, 274], [275, 298], [256, 354], [237, 298], [218, 274]], colors.navyDeep);
  polygon([[237, 232], [224, 200], [245, 222]], colors.navy);
  polygon([[275, 232], [288, 200], [267, 222]], colors.navy);
  polygon([[229, 253], [245, 258], [232, 263]], colors.paper);
  polygon([[283, 253], [267, 258], [280, 263]], colors.paper);
  polygon([[245, 285], [256, 303], [267, 285], [256, 291]], colors.red);
  line([45, 91], [143, 103], colors.blueLight, 2);
  line([368, 101], [463, 86], colors.blueLight, 2);
  line([48, 423], [161, 274], colors.blueLight, 2);
  line([354, 400], [461, 423], colors.blueLight, 2);

  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y += 1) {
    const rowOffset = y * (size * 4 + 1);
    rows[rowOffset] = 0;
    pixels.copy(rows, rowOffset + 1, y * size * 4, (y + 1) * size * 4);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(rows, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
  return png;
}

for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  writeFileSync(new URL(name, outDir), renderIcon(size));
}
