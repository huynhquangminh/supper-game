export class Color { constructor(r = 0, g = 0, b = 0, a = 255) { this.r = r; this.g = g; this.b = b; this.a = a; } fromHEX(h) { const n = parseInt(h.slice(1), 16); this.r = n >> 16; this.g = n >> 8 & 255; this.b = n & 255; return this; } }
export class Graphics {}
Graphics.LineJoin = {}; Graphics.LineCap = {};
