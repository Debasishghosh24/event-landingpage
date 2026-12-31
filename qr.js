// Minimal deterministic QR Code (Model 2, Byte mode, ECC-M, Versions 1-4) SVG generator.
(function(global){
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for(let i = 0, x = 1; i < 255; i++){ EXP[i] = x; EXP[i+255] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
  const gfMul = (a,b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;
  function rsGen(deg){
    let g = [1];
    for(let i = 0; i < deg; i++){
      const next = new Array(g.length + 1).fill(0);
      for(let j = 0; j < g.length; j++){ next[j] ^= g[j]; next[j+1] ^= gfMul(g[j], EXP[i]); }
      g = next;
    }
    return g;
  }
  function rsEncode(data, ecLen){
    const gen = rsGen(ecLen), out = new Uint8Array(data.length + ecLen);
    out.set(data);
    for(let i = 0; i < data.length; i++){
      const c = out[i];
      if(c) for(let j = 0; j < gen.length; j++) out[i+j] ^= gfMul(gen[j], c);
    }
    return out.slice(data.length);
  }
  // Version specs for ECC-M: [size, dataCodewords, ecCodewords, alignPos]
  const SPECS = [
    null,
    [21, 16, 10, []],
    [25, 28, 16, [6,18]],
    [29, 44, 26, [6,22]],
    [33, 64, 36, [6,26]]
  ];
  function encodeBytes(text){
    const bytes = new TextEncoder().encode(text);
    const ver = SPECS.findIndex((s,i) => i > 0 && bytes.length + 2 <= s[1]);
    if(ver < 0) throw new Error('Payload too long for QR v1-4');
    const [size, dataCW, ecCW, align] = SPECS[ver];
    const bits = [];
    const push = (v, n) => { for(let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
    push(0b0100, 4); push(bytes.length, 8);
    bytes.forEach(b => push(b, 8));
    push(0, Math.min(4, dataCW * 8 - bits.length));
    while(bits.length % 8) bits.push(0);
    const cw = [];
    for(let i = 0; i < bits.length; i += 8) cw.push(bits.slice(i, i + 8).reduce((a,b)=>(a<<1)|b, 0));
    for(let pad = 0; cw.length < dataCW; pad++) cw.push(pad % 2 ? 0x11 : 0xec);
    const ec = rsEncode(cw, ecCW), stream = [...cw, ...ec];
    const m = Array.from({length:size}, () => new Int8Array(size).fill(-1));
    const fixed = Array.from({length:size}, () => new Uint8Array(size));
    const set = (r, c, v) => { if(r>=0 && r<size && c>=0 && c<size){ m[r][c] = v; fixed[r][c] = 1; } };
    const finder = (r0, c0) => {
      for(let r=-1; r<=7; r++) for(let c=-1; c<=7; c++){
        const in7 = r>=0 && r<=6 && c>=0 && c<=6;
        const on = in7 && (r===0||r===6||c===0||c===6||(r>=2&&r<=4&&c>=2&&c<=4));
        set(r0+r, c0+c, on ? 1 : 0);
      }
    };
    finder(0,0); finder(0,size-7); finder(size-7,0);
    if(align.length){
      const p = align[1];
      for(let r=-2; r<=2; r++) for(let c=-2; c<=2; c++)
        set(p+r, p+c, (Math.abs(r)===2||Math.abs(c)===2||(r===0&&c===0)) ? 1 : 0);
    }
    for(let i=8; i<size-8; i++){ if(!fixed[6][i]) set(6,i,i%2===0?1:0); if(!fixed[i][6]) set(i,6,i%2===0?1:0); }
    set(size-8, 8, 1);
    for(let i=0; i<9; i++){ if(!fixed[8][i]) set(8,i,0); if(!fixed[i][8]) set(i,8,0); }
    for(let i=size-8; i<size; i++){ if(!fixed[8][i]) set(8,i,0); if(!fixed[i][8]) set(i,8,0); }
    let bi = 0;
    for(let col = size - 1; col > 0; col -= 2){
      if(col === 6) col--;
      const up = ((size - 1 - col) >> 1) % 2 === 0;
      for(let step = 0; step < size; step++){
        const r = up ? size - 1 - step : step;
        for(let dx = 0; dx < 2; dx++){
          const c = col - dx;
          if(!fixed[r][c]){
            const bit = bi < stream.length * 8 ? (stream[bi >> 3] >> (7 - (bi & 7))) & 1 : 0;
            m[r][c] = bit ^ (((r + c) % 2) === 0 ? 1 : 0);
            bi++;
          }
        }
      }
    }
    // Format info for ECC-M (00) + Mask 0 (000) -> 0b00000 -> BCH = 0x5412 (masked)
    const fmt = 0x5412;
    for(let i=0; i<15; i++){
      const bit = (fmt >> (14 - i)) & 1;
      if(i < 6) m[8][i] = bit; else if(i === 6) m[8][7] = bit; else if(i === 7) m[8][8] = bit; else if(i === 8) m[7][8] = bit; else m[14 - i][8] = bit;
      if(i < 8) m[size - 1 - i][8] = bit; else m[8][size - 15 + i] = bit;
    }
    return { size, matrix: m };
  }
  function ticketQR(text, px = 132){
    const { size, matrix } = encodeBytes(String(text));
    const quiet = 4, total = size + quiet * 2;
    let d = '';
    for(let r = 0; r < size; r++) for(let c = 0; c < size; c++)
      if(matrix[r][c]) d += `M${c+quiet},${r+quiet}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="QR code for ticket ${String(text).replace(/[<>&"]/g,'')}"><rect width="${total}" height="${total}" fill="#fff"/><path d="${d}" fill="#111"/></svg>`;
  }
  global.ticketQR = ticketQR;
})(window);
