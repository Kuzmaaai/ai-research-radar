import zlib from 'node:zlib';

/**
 * 零依赖 PDF 文本提取（仅用 Node 内置 zlib）。
 *
 * 适用范围：带文本层的 PDF（arXiv 上的 LaTeX/pdfTeX 输出等）。
 * 支持：间接对象扫描、FlateDecode 流、/Type /ObjStm 压缩对象流、/ToUnicode CMap
 * （bfchar / bfrange）、Type0 双字节编码、简单字体、内容流文本算子
 * （BT/ET、Tf、Tj、TJ、'、"、Td、TD、Tm、T*、TL、Tc、Tw、Tz、Ts）与 Form XObject；
 * 跳过图片 XObject 与内联图像。
 *
 * 不支持：加密 PDF、扫描件（无文本层）、缺少 ToUnicode 的 Type0 字体、竖排/CID 字体映射。
 * 不追求版面还原：按内容流顺序与文字坐标推断换行与空格。
 */

export class PdfError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'PdfError';
    this.code = code;
  }
}

export function isPdfBuffer(buffer) {
  if (!buffer || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('latin1') === '%PDF-';
}

const KW_OBJ = Buffer.from('obj');
const KW_STREAM = Buffer.from('stream');
const KW_ENDSTREAM = Buffer.from('endstream');
const KW_ENDOBJ = Buffer.from('endobj');

const LIGATURE_MAP = {
  '\uFB00': 'ff',
  '\uFB01': 'fi',
  '\uFB02': 'fl',
  '\uFB03': 'ffi',
  '\uFB04': 'ffl',
  '\uFB05': 'st',
  '\uFB06': 'st',
};

const WIN_ANSI_EXTRA = {
  0x80: '\u20AC',
  0x82: '\u201A',
  0x83: '\u0192',
  0x84: '\u201E',
  0x85: '\u2026',
  0x86: '\u2020',
  0x87: '\u2021',
  0x88: '\u02C6',
  0x89: '\u2030',
  0x8A: '\u0160',
  0x8B: '\u2039',
  0x8C: '\u0152',
  0x8E: '\u017D',
  0x91: '\u2018',
  0x92: '\u2019',
  0x93: '\u201C',
  0x94: '\u201D',
  0x95: '\u2022',
  0x96: '\u2013',
  0x97: '\u2014',
  0x98: '\u02DC',
  0x99: '\u2122',
  0x9A: '\u0161',
  0x9B: '\u203A',
  0x9C: '\u0153',
  0x9E: '\u017E',
  0x9F: '\u0178',
};

// ---------------------------------------------------------------------------
// 字节/字符串基础工具
// ---------------------------------------------------------------------------

function isWsCode(c) {
  return c === 0 || c === 9 || c === 10 || c === 12 || c === 13 || c === 32;
}

function isDelimCode(c) {
  return (
    c === 40 || // (
    c === 41 || // )
    c === 60 || // <
    c === 62 || // >
    c === 91 || // [
    c === 93 || // ]
    c === 123 || // {
    c === 125 || // }
    c === 47 || // /
    c === 37 // %
  );
}

function skipObjWs(s, i) {
  const len = s.length;
  while (i < len) {
    const c = s.charCodeAt(i);
    if (isWsCode(c)) {
      i++;
      continue;
    }
    if (c === 37) {
      while (i < len && s.charCodeAt(i) !== 10 && s.charCodeAt(i) !== 13) i++;
      continue;
    }
    break;
  }
  return i;
}

function readNumberToken(s, i) {
  const len = s.length;
  let j = i;
  if (s[j] === '+' || s[j] === '-') j++;
  let digits = 0;
  while (j < len && s.charCodeAt(j) >= 48 && s.charCodeAt(j) <= 57) {
    j++;
    digits++;
  }
  if (s[j] === '.') {
    j++;
    while (j < len && s.charCodeAt(j) >= 48 && s.charCodeAt(j) <= 57) {
      j++;
      digits++;
    }
  }
  if (digits === 0) return null;
  const value = Number(s.slice(i, j));
  if (!Number.isFinite(value)) return null;
  return { value, end: j };
}

function readLiteralString(s, i) {
  const len = s.length;
  let j = i + 1;
  let depth = 1;
  let out = '';
  while (j < len) {
    const c = s.charCodeAt(j);
    if (c === 92) {
      j++;
      if (j >= len) break;
      const e = s[j];
      if (e === 'n') {
        out += '\n';
        j++;
      } else if (e === 'r') {
        out += '\r';
        j++;
      } else if (e === 't') {
        out += '\t';
        j++;
      } else if (e === 'b') {
        out += '\b';
        j++;
      } else if (e === 'f') {
        out += '\f';
        j++;
      } else if (e === '(' || e === ')' || e === '\\') {
        out += e;
        j++;
      } else if (e === '\r') {
        j++;
        if (s[j] === '\n') j++;
      } else if (e === '\n') {
        j++;
      } else if (e >= '0' && e <= '7') {
        let oct = '';
        let k = 0;
        while (k < 3 && j < len && s[j] >= '0' && s[j] <= '7') {
          oct += s[j];
          j++;
          k++;
        }
        out += String.fromCharCode(parseInt(oct, 8) & 0xff);
      } else {
        out += e;
        j++;
      }
      continue;
    }
    if (c === 40) {
      depth++;
      out += '(';
      j++;
      continue;
    }
    if (c === 41) {
      depth--;
      j++;
      if (depth === 0) break;
      out += ')';
      continue;
    }
    out += s[j];
    j++;
  }
  return { value: out, end: j };
}

function readHexString(s, i) {
  const len = s.length;
  let j = i + 1;
  let hex = '';
  while (j < len) {
    const ch = s[j];
    if (ch === '>') {
      j++;
      break;
    }
    if ((ch >= '0' && ch <= '9') || (ch >= 'a' && ch <= 'f') || (ch >= 'A' && ch <= 'F')) hex += ch;
    j++;
  }
  if (hex.length % 2 === 1) hex += '0';
  let out = '';
  for (let k = 0; k < hex.length; k += 2) out += String.fromCharCode(parseInt(hex.slice(k, k + 2), 16));
  return { value: out, end: j };
}

function readName(s, i) {
  const len = s.length;
  let j = i + 1;
  let out = '';
  while (j < len) {
    const c = s.charCodeAt(j);
    if (isWsCode(c) || isDelimCode(c)) break;
    if (c === 35 && j + 2 < len) {
      const hx = s.slice(j + 1, j + 3);
      if (/^[0-9A-Fa-f]{2}$/.test(hx)) {
        out += String.fromCharCode(parseInt(hx, 16));
        j += 3;
        continue;
      }
    }
    out += s[j];
    j++;
  }
  return { value: out, end: j };
}

// ---------------------------------------------------------------------------
// PDF 对象语法解析（字典 / 数组 / 引用 / 名字 / 字符串 / 数字）
// ---------------------------------------------------------------------------

function parseObjectValue(s, i) {
  const len = s.length;
  i = skipObjWs(s, i);
  if (i >= len) return { value: null, end: i };
  const c = s.charCodeAt(i);
  if (c === 60) {
    if (s.charCodeAt(i + 1) === 60) return parseObjectDict(s, i);
    const r = readHexString(s, i);
    return { value: r.value, end: r.end };
  }
  if (c === 91) return parseObjectArray(s, i);
  if (c === 40) {
    const r = readLiteralString(s, i);
    return { value: r.value, end: r.end };
  }
  if (c === 47) {
    const r = readName(s, i);
    return { value: r.value, end: r.end };
  }
  if (c === 43 || c === 45 || c === 46 || (c >= 48 && c <= 57)) {
    const r = readNumberToken(s, i);
    if (r) {
      if (Number.isInteger(r.value)) {
        const k = skipObjWs(s, r.end);
        let k2 = k;
        if (k2 < len && (s[k2] === '+' || s[k2] === '-')) k2++;
        let d0 = k2;
        while (k2 < len && s.charCodeAt(k2) >= 48 && s.charCodeAt(k2) <= 57) k2++;
        if (k2 > d0) {
          const k3 = skipObjWs(s, k2);
          if (
            s[k3] === 'R' &&
            (k3 + 1 >= len || isWsCode(s.charCodeAt(k3 + 1)) || isDelimCode(s.charCodeAt(k3 + 1)))
          ) {
            const gen = Number(s.slice(k, k2));
            return { value: { ref: r.value, gen }, end: k3 + 1 };
          }
        }
      }
      return { value: r.value, end: r.end };
    }
  }
  let j = i;
  while (j < len && !isWsCode(s.charCodeAt(j)) && !isDelimCode(s.charCodeAt(j))) j++;
  if (j === i) j = i + 1;
  const word = s.slice(i, j);
  if (word === 'true') return { value: true, end: j };
  if (word === 'false') return { value: false, end: j };
  if (word === 'null') return { value: null, end: j };
  return { value: null, end: j };
}

function parseObjectDict(s, i) {
  const len = s.length;
  const dict = Object.create(null);
  i += 2;
  while (i < len) {
    i = skipObjWs(s, i);
    if (s.charCodeAt(i) === 62 && s.charCodeAt(i + 1) === 62) {
      i += 2;
      break;
    }
    if (s.charCodeAt(i) !== 47) {
      // 非法内容：跳过一格避免死循环
      const next = parseObjectValue(s, i);
      if (next.end <= i) break;
      i = next.end;
      continue;
    }
    const nameRes = readName(s, i);
    const valRes = parseObjectValue(s, nameRes.end);
    dict[nameRes.value] = valRes.value;
    i = valRes.end > nameRes.end ? valRes.end : nameRes.end;
  }
  return { value: dict, end: i };
}

function parseObjectArray(s, i) {
  const len = s.length;
  const arr = [];
  i += 1;
  while (i < len) {
    i = skipObjWs(s, i);
    if (s.charCodeAt(i) === 93) {
      i += 1;
      break;
    }
    const before = i;
    const valRes = parseObjectValue(s, i);
    if (valRes.end <= before) break;
    arr.push(valRes.value);
    i = valRes.end;
  }
  return { value: arr, end: i };
}

function parseObjectString(raw) {
  if (!raw) return null;
  const res = parseObjectValue(raw, 0);
  return res.value;
}

// ---------------------------------------------------------------------------
// 顶层对象扫描与流物化
// ---------------------------------------------------------------------------

function isWsByte(b) {
  return b === 0 || b === 9 || b === 10 || b === 12 || b === 13 || b === 32;
}

function isDigitByte(b) {
  return b >= 48 && b <= 57;
}

function scanObjects(buf, records) {
  const len = buf.length;
  let pos = 0;
  while (pos < len) {
    const idx = buf.indexOf(KW_OBJ, pos);
    if (idx === -1) break;
    if (idx === 0 || !isWsByte(buf[idx - 1])) {
      pos = idx + 3;
      continue;
    }
    let i = idx - 1;
    while (i >= 0 && isWsByte(buf[i])) i--;
    const genEnd = i + 1;
    while (i >= 0 && isDigitByte(buf[i])) i--;
    const genStart = i + 1;
    if (genStart === genEnd || i < 0 || !isWsByte(buf[i])) {
      pos = idx + 3;
      continue;
    }
    while (i >= 0 && isWsByte(buf[i])) i--;
    const numEnd = i + 1;
    while (i >= 0 && isDigitByte(buf[i])) i--;
    const numStart = i + 1;
    if (numStart === numEnd || (i >= 0 && !isWsByte(buf[i]))) {
      pos = idx + 3;
      continue;
    }
    const num = Number(buf.toString('latin1', numStart, numEnd));
    const gen = Number(buf.toString('latin1', genStart, genEnd));
    if (!Number.isSafeInteger(num) || num <= 0 || num > 100000000) {
      pos = idx + 3;
      continue;
    }

    const bodyStart = idx + 3;
    const endobjIdx = buf.indexOf(KW_ENDOBJ, bodyStart);

    // 查找 stream 关键字（排除 endstream 中的 stream，后接 CR/LF）
    let streamKw = -1;
    let search = bodyStart;
    while (true) {
      const k = buf.indexOf(KW_STREAM, search);
      if (k === -1) break;
      if (endobjIdx !== -1 && k > endobjIdx) break;
      const prev = buf[k - 1];
      const next = buf[k + 6];
      if (prev !== 0x64 && (next === 0x0a || next === 0x0d)) {
        streamKw = k;
        break;
      }
      search = k + 6;
    }

    if (streamKw === -1) {
      const dictEnd = endobjIdx === -1 ? len : endobjIdx;
      const value = parseObjectString(buf.toString('latin1', bodyStart, dictEnd));
      if (!records.has(num)) records.set(num, { num, gen, value, stream: null });
      pos = endobjIdx === -1 ? len : endobjIdx + 6;
      continue;
    }

    const value = parseObjectString(buf.toString('latin1', bodyStart, streamKw));
    let streamStart = streamKw + 6;
    if (buf[streamStart] === 0x0d) streamStart++;
    if (buf[streamStart] === 0x0a) streamStart++;

    const dict = asDict(value);
    let declaredLength = null;
    let lengthRef = null;
    if (dict && dict.Length !== undefined) {
      if (Number.isInteger(dict.Length) && dict.Length >= 0) declaredLength = dict.Length;
      else if (isRef(dict.Length)) lengthRef = dict.Length;
    }

    const endstreamIdx = buf.indexOf(KW_ENDSTREAM, streamStart);
    records.set(num, {
      num,
      gen,
      value,
      stream: null,
      streamStart,
      declaredLength,
      lengthRef,
      endstreamIdx,
    });
    // 推进到下个对象：优先按声明长度跳过二进制流
    if (declaredLength !== null && streamStart + declaredLength <= len) {
      const after = buf.indexOf(KW_ENDOBJ, Math.min(len, streamStart + declaredLength));
      pos = after === -1 ? Math.min(len, streamStart + declaredLength) : after + 6;
    } else if (endstreamIdx !== -1) {
      const after = buf.indexOf(KW_ENDOBJ, endstreamIdx + 9);
      pos = after === -1 ? endstreamIdx + 9 : after + 6;
    } else {
      pos = endobjIdx === -1 ? len : endobjIdx + 6;
    }
  }
}

function finalizeStreams(buf, records) {
  const len = buf.length;
  for (const rec of records.values()) {
    if (rec.streamStart === undefined) continue;
    let length = Number.isInteger(rec.declaredLength) ? rec.declaredLength : null;
    if (length === null && rec.lengthRef) {
      const target = records.get(rec.lengthRef.ref);
      const v = target?.value;
      if (Number.isInteger(v) && v >= 0) length = v;
    }
    let resolved = false;
    if (length !== null && rec.streamStart + length <= len) {
      let t = rec.streamStart + length;
      let steps = 0;
      while (t < len && isWsByte(buf[t]) && steps < 8) {
        t++;
        steps++;
      }
      if (t + KW_ENDSTREAM.length <= len && buf.compare(KW_ENDSTREAM, 0, KW_ENDSTREAM.length, t, t + KW_ENDSTREAM.length) === 0) {
        rec.stream = buf.subarray(rec.streamStart, rec.streamStart + length);
        resolved = true;
      }
    }
    if (!resolved) {
      const endIdx = rec.endstreamIdx >= 0 ? rec.endstreamIdx : -1;
      if (endIdx > rec.streamStart) {
        let end = endIdx;
        if (end > rec.streamStart && buf[end - 1] === 0x0a) end--;
        if (end > rec.streamStart && buf[end - 1] === 0x0d) end--;
        rec.stream = buf.subarray(rec.streamStart, Math.max(rec.streamStart, end));
      } else {
        rec.stream = null;
      }
    }
    delete rec.streamStart;
    delete rec.declaredLength;
    delete rec.lengthRef;
    delete rec.endstreamIdx;
  }
}

function inflatePdf(data) {
  const opts = { finishFlush: zlib.constants.Z_SYNC_FLUSH };
  try {
    return zlib.inflateSync(data, opts);
  } catch {
    /* try next */
  }
  try {
    return zlib.inflateRawSync(data, opts);
  } catch {
    /* try next */
  }
  try {
    return zlib.unzipSync(data);
  } catch {
    /* give up */
  }
  return null;
}

function asciiHexDecode(text) {
  let hex = '';
  for (const ch of text) {
    if (ch === '>') break;
    if ((ch >= '0' && ch <= '9') || (ch >= 'a' && ch <= 'f') || (ch >= 'A' && ch <= 'F')) hex += ch;
  }
  if (hex.length % 2 === 1) hex += '0';
  const out = Buffer.alloc(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function decodeStream(rec, records) {
  if (!rec.stream) return null;
  const dict = asDict(rec.value);
  if (!dict) return rec.stream;
  const rawFilter = resolveValue(records, dict.Filter);
  const filters = Array.isArray(rawFilter) ? rawFilter.map((f) => resolveValue(records, f)) : rawFilter ? [resolveValue(records, rawFilter)] : [];
  let data = rec.stream;
  for (const f of filters) {
    if (f === 'FlateDecode' || f === 'Fl') {
      data = inflatePdf(data);
      if (!data) return null;
    } else if (f === 'ASCIIHexDecode' || f === 'AHx') {
      data = asciiHexDecode(data.toString('latin1'));
    } else {
      // 图片编码（DCTDecode / JPXDecode 等）与文本提取无关
      return null;
    }
  }
  return data;
}

function expandObjectStreams(records) {
  const snapshots = [...records.values()];
  for (const rec of snapshots) {
    const dict = asDict(rec.value);
    if (!dict || dict.Type !== 'ObjStm' || !rec.stream) continue;
    const data = decodeStream(rec, records);
    if (!data) continue;
    const text = data.toString('latin1');
    const n = toNumber(resolveValue(records, dict.N));
    const first = toNumber(resolveValue(records, dict.First));
    if (!Number.isInteger(n) || n <= 0 || !Number.isInteger(first) || first <= 0) continue;
    const header = text.slice(0, first).trim().split(/\s+/).map((x) => Number(x));
    for (let k = 0; k < n; k++) {
      const objNum = header[k * 2];
      const offset = header[k * 2 + 1];
      if (!Number.isSafeInteger(objNum) || objNum <= 0 || !Number.isFinite(offset)) continue;
      if (records.has(objNum)) continue;
      const start = first + offset;
      if (start < 0 || start >= text.length) continue;
      const nextOffset = header[(k + 1) * 2 + 1];
      const end = k + 1 < n && Number.isFinite(nextOffset) ? Math.min(text.length, first + nextOffset) : text.length;
      const value = parseObjectString(text.slice(start, Math.max(start, end)));
      records.set(objNum, { num: objNum, gen: 0, value, stream: null, fromObjStm: true });
    }
  }
}

// ---------------------------------------------------------------------------
// 值工具
// ---------------------------------------------------------------------------

function isRef(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && Number.isInteger(v.ref) && !(v instanceof Uint8Array);
}

function asDict(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && !isRef(v) && !(v instanceof Uint8Array) ? v : null;
}

function toNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return NaN;
}

function resolveValue(records, value) {
  let v = value;
  let guard = 0;
  while (isRef(v) && guard++ < 32) {
    const rec = records.get(v.ref);
    v = rec ? rec.value : null;
  }
  return v;
}

// ---------------------------------------------------------------------------
// ToUnicode CMap
// ---------------------------------------------------------------------------

function cmapTokens(block) {
  const out = [];
  const re = /<([0-9A-Fa-f\s]*)>|\[|\]/g;
  let m;
  while ((m = re.exec(block))) {
    if (m[0] === '[' || m[0] === ']') out.push(m[0]);
    else out.push(m[1].replace(/\s+/g, ''));
  }
  return out;
}

function utf16FromHex(hex) {
  const clean = String(hex || '').replace(/[^0-9A-Fa-f]/g, '');
  if (!clean) return '';
  const padded = clean.length % 4 === 0 ? clean : clean.padStart(Math.ceil(clean.length / 4) * 4, '0');
  let out = '';
  for (let i = 0; i < padded.length; i += 4) out += String.fromCharCode(parseInt(padded.slice(i, i + 4), 16) || 0);
  return out;
}

function incrementUtf16(base, offset) {
  if (!base) return '';
  const units = [];
  for (let i = 0; i < base.length; i++) units.push(base.charCodeAt(i));
  if (units.length === 0) return base;
  let carry = offset;
  for (let i = units.length - 1; i >= 0 && carry > 0; i--) {
    const total = units[i] + carry;
    units[i] = total & 0xffff;
    carry = Math.floor(total / 0x10000);
  }
  return String.fromCharCode(...units);
}

function parseCMap(text) {
  const map = new Map();
  const codespace = [];
  let m;
  const bfcharRe = /beginbfchar([\s\S]*?)endbfchar/g;
  while ((m = bfcharRe.exec(text))) {
    const toks = cmapTokens(m[1]);
    for (let i = 0; i + 1 < toks.length; i += 2) {
      const src = toks[i];
      const dst = toks[i + 1];
      if (typeof src !== 'string' || typeof dst !== 'string') continue;
      const code = parseInt(src || '0', 16);
      if (Number.isFinite(code)) map.set(code, utf16FromHex(dst));
    }
  }
  const bfrangeRe = /beginbfrange([\s\S]*?)endbfrange/g;
  while ((m = bfrangeRe.exec(text))) {
    const toks = cmapTokens(m[1]);
    let i = 0;
    while (i < toks.length) {
      const lo = toks[i];
      const hi = toks[i + 1];
      if (typeof lo !== 'string' || typeof hi !== 'string') {
        i++;
        continue;
      }
      const loCode = parseInt(lo || '0', 16);
      const hiCode = parseInt(hi || '0', 16);
      if (!Number.isFinite(loCode) || !Number.isFinite(hiCode)) {
        i++;
        continue;
      }
      i += 2;
      if (toks[i] === '[') {
        i++;
        let code = loCode;
        while (i < toks.length && toks[i] !== ']') {
          if (typeof toks[i] === 'string' && code <= hiCode) {
            map.set(code, utf16FromHex(toks[i]));
            code++;
          }
          i++;
        }
        i++;
        continue;
      }
      const dst = toks[i];
      if (typeof dst !== 'string') {
        i++;
        continue;
      }
      i++;
      const base = utf16FromHex(dst);
      const limit = Math.min(hiCode, loCode + 65535);
      for (let code = loCode; code <= limit; code++) {
        map.set(code, incrementUtf16(base, code - loCode));
      }
    }
  }
  const csRe = /begincodespacerange([\s\S]*?)endcodespacerange/g;
  while ((m = csRe.exec(text))) {
    const toks = cmapTokens(m[1]);
    for (let i = 0; i + 1 < toks.length; i += 2) {
      const low = toks[i];
      const high = toks[i + 1];
      if (typeof low !== 'string' || typeof high !== 'string') continue;
      codespace.push({
        len: Math.max(1, Math.ceil((low.length || 2) / 2)),
        low: parseInt(low || '0', 16),
        high: parseInt(high || '0', 16),
      });
    }
  }
  return { map, codespace };
}

// ---------------------------------------------------------------------------
// 文档对象
// ---------------------------------------------------------------------------

class PdfDocument {
  constructor(buf, records) {
    this.buf = buf;
    this.records = records;
    this.fontCache = new Map();
  }

  resolve(value) {
    return resolveValue(this.records, value);
  }

  recordOf(value) {
    if (!isRef(value)) return null;
    return this.records.get(value.ref) || null;
  }

  streamOf(value) {
    const rec = this.recordOf(value);
    if (!rec || !rec.stream) return null;
    if (rec.decoded === undefined) rec.decoded = decodeStream(rec, this.records);
    return rec.decoded;
  }

  loadFont(value) {
    const cacheKey = isRef(value) ? value.ref : null;
    if (cacheKey !== null && this.fontCache.has(cacheKey)) return this.fontCache.get(cacheKey);
    const dict = this.resolve(value);
    let font = null;
    if (asDict(dict)) {
      const subtype = typeof dict.Subtype === 'string' ? dict.Subtype : '';
      font = {
        subtype,
        type0: subtype === 'Type0',
        twoByte: false,
        map: null,
        mapSize: 0,
        codespace: [],
        widths: null,
        dw: 1000,
      };
      const tu = this.streamOf(dict.ToUnicode);
      if (tu) {
        const cmap = parseCMap(tu.toString('latin1'));
        font.map = cmap.map;
        font.mapSize = cmap.map.size;
        font.codespace = cmap.codespace;
      }
      if (font.type0) {
        font.twoByte = true;
        if (font.codespace.length > 0) {
          const lengths = new Set(font.codespace.map((r) => r.len));
          if (lengths.size === 1 && lengths.has(1)) font.twoByte = false;
        }
        const descArr = this.resolve(dict.DescendantFonts);
        const desc = Array.isArray(descArr) ? this.resolve(descArr[0]) : null;
        if (asDict(desc)) {
          const dw = toNumber(this.resolve(desc.DW));
          if (Number.isFinite(dw) && dw > 0) font.dw = dw;
          const w = this.resolve(desc.W);
          if (Array.isArray(w)) {
            const widths = new Map();
            for (let i = 0; i < w.length && i < 400000; ) {
              const first = toNumber(this.resolve(w[i]));
              const secondRaw = this.resolve(w[i + 1]);
              if (!Number.isFinite(first)) {
                i++;
                continue;
              }
              if (Array.isArray(secondRaw)) {
                for (let k = 0; k < secondRaw.length; k++) {
                  const wv = toNumber(this.resolve(secondRaw[k]));
                  if (Number.isFinite(wv)) widths.set(first + k, wv);
                }
                i += 2;
              } else {
                const last = toNumber(secondRaw);
                const wv = toNumber(this.resolve(w[i + 2]));
                if (Number.isFinite(last) && Number.isFinite(wv)) {
                  for (let c = first; c <= last && c - first < 65536; c++) widths.set(c, wv);
                }
                i += 3;
              }
            }
            font.widths = widths;
          }
        }
      } else {
        font.dw = 500;
        const firstChar = toNumber(this.resolve(dict.FirstChar));
        const widthsArr = this.resolve(dict.Widths);
        if (Array.isArray(widthsArr)) {
          const widths = new Map();
          const base = Number.isFinite(firstChar) ? firstChar : 0;
          for (let k = 0; k < widthsArr.length; k++) {
            const wv = toNumber(this.resolve(widthsArr[k]));
            if (Number.isFinite(wv)) widths.set(base + k, wv);
          }
          font.widths = widths;
        }
      }
    }
    if (cacheKey !== null) this.fontCache.set(cacheKey, font);
    return font;
  }
}

// ---------------------------------------------------------------------------
// 字符解码
// ---------------------------------------------------------------------------

function winAnsiChar(code) {
  if (code >= 32 && code <= 126) return String.fromCharCode(code);
  if (Object.hasOwn(WIN_ANSI_EXTRA, code)) return WIN_ANSI_EXTRA[code];
  if (code >= 160 && code <= 255) return String.fromCharCode(code);
  return '';
}

function glyphWidth(font, code) {
  if (font.widths) {
    const w = font.widths.get(code);
    if (Number.isFinite(w)) return w;
  }
  return font.dw || 500;
}

function decodeText(font, raw) {
  let out = '';
  let width = 0;
  let count = 0;
  let spaces = 0;
  let missing = 0;
  if (!font) {
    for (let i = 0; i < raw.length; i++) {
      const ch = winAnsiChar(raw.charCodeAt(i));
      if (ch) {
        out += ch;
        if (ch === ' ') spaces++;
      } else missing++;
      width += 500;
      count++;
    }
    return { text: out, width, count, spaces, missing };
  }
  const map = font.map;
  if (font.twoByte) {
    for (let i = 0; i < raw.length; i += 2) {
      const code = (raw.charCodeAt(i) << 8) | (i + 1 < raw.length ? raw.charCodeAt(i + 1) : 0);
      count++;
      const ch = map ? map.get(code) : undefined;
      if (ch === undefined || ch === null) missing++;
      else {
        out += ch;
        if (ch === ' ') spaces++;
      }
      width += glyphWidth(font, code);
    }
  } else {
    for (let i = 0; i < raw.length; i++) {
      const code = raw.charCodeAt(i);
      count++;
      let ch;
      if (map && map.has(code)) ch = map.get(code);
      else {
        ch = winAnsiChar(code);
        if (!ch) missing++;
      }
      if (ch) {
        out += ch;
        if (ch === ' ') spaces++;
      }
      width += glyphWidth(font, code);
    }
  }
  return { text: out, width, count, spaces, missing };
}

// ---------------------------------------------------------------------------
// 内容流词法
// ---------------------------------------------------------------------------

function readTokenAt(s, i) {
  const len = s.length;
  i = skipObjWs(s, i);
  if (i >= len) return null;
  const c = s.charCodeAt(i);
  if (c === 40) {
    const r = readLiteralString(s, i);
    return { tok: { type: 'str', value: r.value }, end: r.end };
  }
  if (c === 60) {
    if (s.charCodeAt(i + 1) === 60) return { tok: { type: 'dict-start' }, end: i + 2 };
    const r = readHexString(s, i);
    return { tok: { type: 'str', value: r.value }, end: r.end };
  }
  if (c === 62 && s.charCodeAt(i + 1) === 62) return { tok: { type: 'dict-end' }, end: i + 2 };
  if (c === 91) return { tok: { type: 'arr-start' }, end: i + 1 };
  if (c === 93) return { tok: { type: 'arr-end' }, end: i + 1 };
  if (c === 47) {
    const r = readName(s, i);
    return { tok: { type: 'name', value: r.value }, end: r.end };
  }
  if (c === 43 || c === 45 || c === 46 || (c >= 48 && c <= 57)) {
    const r = readNumberToken(s, i);
    if (r) return { tok: { type: 'num', value: r.value }, end: r.end };
  }
  if (c === 39 || c === 34) return { tok: { type: 'op', value: s[i] }, end: i + 1 };
  let j = i;
  while (j < len) {
    const cc = s.charCodeAt(j);
    if (isWsCode(cc) || isDelimCode(cc) || cc === 39 || cc === 34) break;
    j++;
  }
  if (j === i) j = i + 1;
  const word = s.slice(i, j);
  if (word === 'true') return { tok: { type: 'bool', value: true }, end: j };
  if (word === 'false') return { tok: { type: 'bool', value: false }, end: j };
  if (word === 'null') return { tok: { type: 'null', value: null }, end: j };
  return { tok: { type: 'op', value: word }, end: j };
}

function parseOperand(s, i) {
  const r = readTokenAt(s, i);
  if (!r) return null;
  const t = r.tok;
  if (t.type === 'arr-start') {
    const items = [];
    let pos = r.end;
    while (pos < s.length) {
      const nx = readTokenAt(s, pos);
      if (!nx) {
        pos = s.length;
        break;
      }
      if (nx.tok.type === 'arr-end') {
        pos = nx.end;
        break;
      }
      const sub = parseOperand(s, pos);
      if (!sub) {
        pos = nx.end;
        continue;
      }
      items.push(sub.tok);
      pos = sub.end;
    }
    return { tok: { type: 'arr', value: items }, end: pos };
  }
  if (t.type === 'dict-start') {
    let depth = 1;
    let pos = r.end;
    while (pos < s.length && depth > 0) {
      const nx = readTokenAt(s, pos);
      if (!nx) {
        pos = s.length;
        break;
      }
      if (nx.tok.type === 'dict-start') depth++;
      else if (nx.tok.type === 'dict-end') depth--;
      pos = nx.end;
    }
    return { tok: { type: 'dict', value: null }, end: pos };
  }
  return { tok: t, end: r.end };
}

class ContentLexer {
  constructor(source) {
    this.s = source;
    this.i = 0;
  }

  next() {
    const s = this.s;
    while (this.i < s.length) {
      const r = parseOperand(s, this.i);
      if (!r) return null;
      this.i = r.end;
      const t = r.tok;
      if (t.type === 'arr-end' || t.type === 'dict-end' || t.type === 'dict-start' || t.type === 'arr-start') continue;
      return t;
    }
    return null;
  }

  skipInlineImage() {
    const s = this.s;
    let idx = s.indexOf('ID', this.i);
    if (idx === -1) {
      this.i = s.length;
      return;
    }
    let p = idx + 2;
    while (p < s.length && isWsCode(s.charCodeAt(p))) p++;
    const re = /[\s]EI(?=[\s]|$)/g;
    re.lastIndex = p;
    const m = re.exec(s);
    this.i = m ? m.index + m[0].length : s.length;
  }
}

// ---------------------------------------------------------------------------
// 文本落盘：按坐标推断换行与空格
// ---------------------------------------------------------------------------

class PageTextSink {
  constructor() {
    this.lines = [];
    this.current = null;
  }

  push(text, x0, y0, x1, size) {
    if (!text) return;
    const fontSize = Math.max(1, size || 10);
    if (!this.current) {
      this.current = { y: y0, endX: x1, size: fontSize, parts: [text] };
      return;
    }
    const cur = this.current;
    const refSize = Math.max(6, Math.min(cur.size, fontSize));
    const dy = Math.abs(y0 - cur.y);
    if (dy > refSize * 0.55) {
      this.flush();
      this.current = { y: y0, endX: x1, size: fontSize, parts: [text] };
      return;
    }
    const gap = x0 - cur.endX;
    if (gap > Math.max(0.5, 0.14 * fontSize)) {
      const joined = cur.parts.join('');
      if (joined && !/\s$/.test(joined) && !/^\s/.test(text)) cur.parts.push(' ');
    }
    cur.parts.push(text);
    cur.endX = x1;
    if (fontSize > cur.size) cur.size = fontSize;
  }

  flush() {
    if (!this.current) return;
    const line = this.current.parts.join('').replace(/[ \t]+/g, ' ').trimEnd();
    this.lines.push(line);
    this.current = null;
  }

  finish() {
    this.flush();
    return this.lines.join('\n');
  }
}

function matMul(m1, m2) {
  return [
    m1[0] * m2[0] + m1[1] * m2[2],
    m1[0] * m2[1] + m1[1] * m2[3],
    m1[2] * m2[0] + m1[3] * m2[2],
    m1[2] * m2[1] + m1[3] * m2[3],
    m1[4] * m2[0] + m1[5] * m2[2] + m2[4],
    m1[4] * m2[1] + m1[5] * m2[3] + m2[5],
  ];
}

function operandNumber(tok) {
  return tok && tok.type === 'num' && Number.isFinite(tok.value) ? tok.value : 0;
}

function resourceFont(doc, resources, name) {
  const res = doc.resolve(resources);
  const resDict = asDict(res);
  if (!resDict) return null;
  const fonts = doc.resolve(resDict.Font);
  const fontsDict = asDict(fonts);
  if (!fontsDict) return null;
  const entry = fontsDict[name];
  if (entry === undefined) return null;
  return doc.loadFont(entry);
}

function interpretContent(doc, content, resources, sink, stats, depth = 0) {
  if (depth > 3 || !content) return;
  const lexer = new ContentLexer(content);
  let operands = [];
  let state = {
    font: null,
    fontSize: 10,
    leading: 0,
    charSpacing: 0,
    wordSpacing: 0,
    hscale: 1,
    rise: 0,
  };
  const stateStack = [];
  let tm = [1, 0, 0, 1, 0, 0];
  let tlm = [1, 0, 0, 1, 0, 0];

  const moveLine = (tx, ty) => {
    tlm = matMul([1, 0, 0, 1, tx, ty], tlm);
    tm = tlm.slice();
  };

  const show = (raw) => {
    const font = state.font;
    const fs = state.fontSize || 10;
    const hscale = state.hscale || 1;
    const decoded = decodeText(font, raw);
    stats.textRuns++;
    stats.missingGlyphs += decoded.missing;
    const advance =
      ((decoded.width / 1000) * fs + state.charSpacing * decoded.count + state.wordSpacing * decoded.spaces) * hscale;
    const x0 = tm[4];
    const y0 = tm[5] + state.rise;
    const x1 = tm[4] + advance * tm[0];
    if (decoded.text) sink.push(decoded.text, x0, y0, x1, Math.abs(fs) || 10);
    tm[4] = tm[4] + advance * tm[0];
    tm[5] = tm[5] + advance * tm[1];
  };

  while (true) {
    const tok = lexer.next();
    if (!tok) break;
    if (tok.type !== 'op') {
      operands.push(tok);
      continue;
    }
    const op = tok.value;
    switch (op) {
      case 'q':
        stateStack.push({ ...state });
        break;
      case 'Q':
        if (stateStack.length) state = stateStack.pop();
        break;
      case 'BT':
        tm = [1, 0, 0, 1, 0, 0];
        tlm = tm.slice();
        break;
      case 'ET':
        break;
      case 'Tf': {
        const nameTok = operands[0];
        const sizeTok = operands[1];
        if (nameTok && nameTok.type === 'name') state.font = resourceFont(doc, resources, nameTok.value);
        if (sizeTok && sizeTok.type === 'num' && Number.isFinite(sizeTok.value)) state.fontSize = sizeTok.value;
        break;
      }
      case 'Td':
        moveLine(operandNumber(operands[0]), operandNumber(operands[1]));
        break;
      case 'TD': {
        const tx = operandNumber(operands[0]);
        const ty = operandNumber(operands[1]);
        state.leading = -ty;
        moveLine(tx, ty);
        break;
      }
      case 'Tm': {
        const nums = operands.filter((o) => o.type === 'num').map((o) => o.value);
        if (nums.length >= 6) {
          tm = nums.slice(0, 6);
          tlm = tm.slice();
        }
        break;
      }
      case 'T*':
        moveLine(0, -(state.leading || 0));
        break;
      case 'TL':
        state.leading = operandNumber(operands[0]);
        break;
      case 'Tc':
        state.charSpacing = operandNumber(operands[0]);
        break;
      case 'Tw':
        state.wordSpacing = operandNumber(operands[0]);
        break;
      case 'Tz': {
        const v = operandNumber(operands[0]);
        state.hscale = Number.isFinite(v) && v !== 0 ? v / 100 : 1;
        break;
      }
      case 'Ts':
        state.rise = operandNumber(operands[0]);
        break;
      case 'Tj': {
        const s = operands[0];
        if (s && s.type === 'str') show(s.value);
        break;
      }
      case "'": {
        moveLine(0, -(state.leading || 0));
        const s = operands[0];
        if (s && s.type === 'str') show(s.value);
        break;
      }
      case '"': {
        state.wordSpacing = operandNumber(operands[0]);
        state.charSpacing = operandNumber(operands[1]);
        moveLine(0, -(state.leading || 0));
        const s = operands[2];
        if (s && s.type === 'str') show(s.value);
        break;
      }
      case 'TJ': {
        const arr = operands[0];
        if (arr && arr.type === 'arr') {
          const fs = state.fontSize || 10;
          const hscale = state.hscale || 1;
          for (const item of arr.value || []) {
            if (item.type === 'str') show(item.value);
            else if (item.type === 'num') {
              const tx = (-item.value / 1000) * fs * hscale;
              tm[4] += tx * tm[0];
              tm[5] += tx * tm[1];
            }
          }
        }
        break;
      }
      case 'Do': {
        const nameTok = operands[0];
        if (nameTok && nameTok.type === 'name') {
          const resDict = asDict(doc.resolve(resources));
          const xobjects = resDict ? doc.resolve(resDict.XObject) : null;
          const xobjectsDict = asDict(xobjects);
          if (xobjectsDict) {
            const ref = xobjectsDict[nameTok.value];
            const rec = doc.recordOf(ref);
            const dict = rec ? asDict(rec.value) : null;
            if (dict && dict.Subtype === 'Form') {
              const stream = doc.streamOf(ref);
              if (stream) {
                const formResources = dict.Resources !== undefined ? dict.Resources : resources;
                interpretContent(doc, stream.toString('latin1'), formResources, sink, stats, depth + 1);
              }
            }
          }
        }
        break;
      }
      case 'BI':
        lexer.skipInlineImage();
        break;
      default:
        break;
    }
    operands = [];
  }
}

function collectPages(doc) {
  let catalog = null;
  for (const rec of doc.records.values()) {
    const dict = asDict(rec.value);
    if (dict && dict.Type === 'Catalog' && dict.Pages !== undefined) {
      catalog = dict;
      break;
    }
  }
  let rootPages = catalog ? catalog.Pages : null;
  if (rootPages === undefined || rootPages === null) {
    // 兜底：找没有 Parent 的 /Pages 节点
    for (const rec of doc.records.values()) {
      const dict = asDict(rec.value);
      if (dict && dict.Type === 'Pages' && dict.Parent === undefined) {
        rootPages = { ref: rec.num };
        break;
      }
    }
  }
  if (rootPages === undefined || rootPages === null) throw new PdfError('PDF_NO_PAGES', 'PDF 中找不到页面树（Catalog/Pages 缺失）');

  const pages = [];
  const visited = new Set();
  const walk = (ref, inheritedResources, level) => {
    if (level > 64) return;
    if (isRef(ref)) {
      if (visited.has(ref.ref)) return;
      visited.add(ref.ref);
    }
    const node = asDict(doc.resolve(ref));
    if (!node) return;
    const resources = node.Resources !== undefined ? node.Resources : inheritedResources;
    const kids = doc.resolve(node.Kids);
    if (Array.isArray(kids)) {
      for (const kid of kids) walk(kid, resources, level + 1);
      return;
    }
    if (node.Type === 'Page' || node.Contents !== undefined || node.MediaBox !== undefined) {
      pages.push({ node, resources });
    }
  };
  walk(rootPages, undefined, 0);
  return pages;
}

function extractPageText(doc, page, stats) {
  const contents = page.node.Contents;
  const resolved = doc.resolve(contents);
  const parts = [];
  if (Array.isArray(resolved)) {
    for (const item of resolved) {
      const stream = doc.streamOf(item);
      if (stream) parts.push(stream.toString('latin1'));
    }
  } else {
    const stream = doc.streamOf(contents);
    if (stream) parts.push(stream.toString('latin1'));
  }
  if (parts.length === 0) return '';
  const sink = new PageTextSink();
  interpretContent(doc, parts.join('\n'), page.resources, sink, stats, 0);
  return sink.finish();
}

function cleanupText(pageTexts) {
  const pages = [];
  for (const raw of pageTexts) {
    const normalized = String(raw || '')
      .replace(/\r\n?/g, '\n')
      .replace(/\u0000/g, '')
      .replace(/[\uFB00-\uFB06]/g, (ch) => LIGATURE_MAP[ch] || ch)
      .replace(/\u00A0/g, ' ');
    const lines = normalized.split('\n').map((line) => line.replace(/[ \t]+/g, ' ').trim());
    const cleaned = [];
    for (const line of lines) {
      if (!line) {
        if (cleaned.length && cleaned[cleaned.length - 1] !== '') cleaned.push('');
      } else {
        cleaned.push(line);
      }
    }
    while (cleaned.length && cleaned[cleaned.length - 1] === '') cleaned.pop();
    const pageText = cleaned.join('\n').trim();
    if (pageText) pages.push(pageText);
  }
  // 保守合并行末断词：小写字母 + 连字符 + 换行 + 小写字母
  return pages
    .join('\n\n')
    .replace(/([A-Za-z])-\n([a-z])/g, '$1$2')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function openPdf(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer || []);
  if (!isPdfBuffer(buf)) throw new PdfError('NOT_PDF', '文件不是 PDF（缺少 %PDF- 文件头）');
  const tail = buf.subarray(Math.max(0, buf.length - 4096)).toString('latin1');
  if (/\/Encrypt\s/.test(tail)) throw new PdfError('PDF_ENCRYPTED', 'PDF 已加密，无法提取文本');
  const records = new Map();
  scanObjects(buf, records);
  for (const rec of records.values()) {
    const dict = asDict(rec.value);
    if (dict && dict.Encrypt !== undefined && ['XRef', 'Catalog'].includes(dict.Type)) {
      throw new PdfError('PDF_ENCRYPTED', 'PDF 已加密，无法提取文本');
    }
  }
  finalizeStreams(buf, records);
  expandObjectStreams(records);
  return new PdfDocument(buf, records);
}

export function pdfToText(buffer, { maxPages = 300 } = {}) {
  const doc = openPdf(buffer);
  const pages = collectPages(doc);
  if (pages.length === 0) throw new PdfError('PDF_NO_PAGES', 'PDF 中没有页面');
  const warnings = [];
  const stats = { textRuns: 0, missingGlyphs: 0, pages: pages.length };
  const limit = Math.max(1, Math.min(pages.length, maxPages));
  const pageTexts = [];
  for (let i = 0; i < limit; i++) {
    let text = '';
    try {
      text = extractPageText(doc, pages[i], stats);
    } catch (error) {
      warnings.push(`第 ${i + 1} 页解析失败：${error.message}`);
    }
    pageTexts.push(text);
  }
  if (pages.length > limit) warnings.push(`PDF 共 ${pages.length} 页，仅提取前 ${limit} 页`);
  const text = cleanupText(pageTexts);
  if (!text) {
    throw new PdfError('PDF_NO_TEXT', 'PDF 中没有可提取的文本层（可能是扫描件、纯图片，或字体缺少 ToUnicode 映射）');
  }
  if (stats.missingGlyphs > 0) warnings.push(`有 ${stats.missingGlyphs} 个字形缺少映射，已跳过`);
  return {
    text,
    chars: text.length,
    pages: pages.length,
    pagesExtracted: limit,
    stats,
    warnings,
  };
}
