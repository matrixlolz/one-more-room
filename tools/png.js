// Png: a very small canvas that can only fill rectangles, and saves them as a PNG.
// It lets the tools make pictures of rooms without a browser.
import { crc32, deflateSync } from 'node:zlib';

export class Paper {
  constructor(width, height, background = '#15122b') {
    this.width = width;
    this.height = height;
    this.dots = Buffer.alloc(width * height * 3);
    this.globalAlpha = 1;
    this.fillStyle = background;
    this.fillRect(0, 0, width, height);
  }

  fillRect(x, y, w, h) {
    const colour = this.fillStyle.match(/[0-9a-f]{2}/gi).map((part) => parseInt(part, 16));
    const alpha = this.globalAlpha;
    const right = Math.min(this.width, Math.round(x + w));
    const bottom = Math.min(this.height, Math.round(y + h));
    for (let j = Math.max(0, Math.round(y)); j < bottom; j++) {
      for (let i = Math.max(0, Math.round(x)); i < right; i++) {
        const at = (j * this.width + i) * 3;
        for (let k = 0; k < 3; k++) this.dots[at + k] = Math.round(this.dots[at + k] * (1 - alpha) + colour[k] * alpha);
      }
    }
  }

  png() {
    const part = (name, data) => {
      const body = Buffer.concat([Buffer.from(name), data]);
      const out = Buffer.alloc(body.length + 8);
      out.writeUInt32BE(data.length, 0);
      body.copy(out, 4);
      out.writeUInt32BE(crc32(body), body.length + 4);
      return out;
    };
    const head = Buffer.alloc(13);
    head.writeUInt32BE(this.width, 0);
    head.writeUInt32BE(this.height, 4);
    head.set([8, 2, 0, 0, 0], 8);
    const lines = Buffer.alloc((this.width * 3 + 1) * this.height);
    for (let y = 0; y < this.height; y++) this.dots.copy(lines, y * (this.width * 3 + 1) + 1, y * this.width * 3, (y + 1) * this.width * 3);
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(lines)), part('IEND', Buffer.alloc(0))]);
  }
}
