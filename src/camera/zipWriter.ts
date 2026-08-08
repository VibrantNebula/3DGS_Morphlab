export interface ZipEntry {
  readonly data: Uint8Array;
  readonly name: string;
}

const ZIP_MIME_TYPE = "application/zip";
const ZIP_VERSION_NEEDED = 20;
const ZIP_STORE_METHOD = 0;

export function createZipBlob(entries: readonly ZipEntry[]): Blob {
  const createdAt = new Date();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    assertZipEntry(entry);
    const nameBytes = new TextEncoder().encode(entry.name);
    const crc = readCrc32(entry.data);
    const dosTime = readDosTime(createdAt);
    const dosDate = readDosDate(createdAt);
    const localHeader = createLocalFileHeader({
      compressedSize: entry.data.byteLength,
      crc,
      dosDate,
      dosTime,
      nameBytes,
      uncompressedSize: entry.data.byteLength,
    });
    const centralHeader = createCentralDirectoryHeader({
      compressedSize: entry.data.byteLength,
      crc,
      dosDate,
      dosTime,
      localHeaderOffset: offset,
      nameBytes,
      uncompressedSize: entry.data.byteLength,
    });

    localParts.push(localHeader, entry.data);
    centralParts.push(centralHeader);
    offset += localHeader.byteLength + entry.data.byteLength;
  }

  const centralDirectoryOffset = offset;
  const centralDirectorySize = centralParts.reduce((total, part) => total + part.byteLength, 0);
  const endRecord = createEndOfCentralDirectoryRecord({
    centralDirectoryOffset,
    centralDirectorySize,
    entryCount: entries.length,
  });

  const parts = [...localParts, ...centralParts, endRecord].map(copyToBlobPart);
  return new Blob(parts, { type: ZIP_MIME_TYPE });
}

function createLocalFileHeader({
  compressedSize,
  crc,
  dosDate,
  dosTime,
  nameBytes,
  uncompressedSize,
}: {
  readonly compressedSize: number;
  readonly crc: number;
  readonly dosDate: number;
  readonly dosTime: number;
  readonly nameBytes: Uint8Array;
  readonly uncompressedSize: number;
}): Uint8Array {
  const header = new Uint8Array(30 + nameBytes.byteLength);
  const view = new DataView(header.buffer);
  writeU32(view, 0, 0x04034b50);
  writeU16(view, 4, ZIP_VERSION_NEEDED);
  writeU16(view, 6, 0);
  writeU16(view, 8, ZIP_STORE_METHOD);
  writeU16(view, 10, dosTime);
  writeU16(view, 12, dosDate);
  writeU32(view, 14, crc);
  writeU32(view, 18, compressedSize);
  writeU32(view, 22, uncompressedSize);
  writeU16(view, 26, nameBytes.byteLength);
  writeU16(view, 28, 0);
  header.set(nameBytes, 30);
  return header;
}

function createCentralDirectoryHeader({
  compressedSize,
  crc,
  dosDate,
  dosTime,
  localHeaderOffset,
  nameBytes,
  uncompressedSize,
}: {
  readonly compressedSize: number;
  readonly crc: number;
  readonly dosDate: number;
  readonly dosTime: number;
  readonly localHeaderOffset: number;
  readonly nameBytes: Uint8Array;
  readonly uncompressedSize: number;
}): Uint8Array {
  const header = new Uint8Array(46 + nameBytes.byteLength);
  const view = new DataView(header.buffer);
  writeU32(view, 0, 0x02014b50);
  writeU16(view, 4, ZIP_VERSION_NEEDED);
  writeU16(view, 6, ZIP_VERSION_NEEDED);
  writeU16(view, 8, 0);
  writeU16(view, 10, ZIP_STORE_METHOD);
  writeU16(view, 12, dosTime);
  writeU16(view, 14, dosDate);
  writeU32(view, 16, crc);
  writeU32(view, 20, compressedSize);
  writeU32(view, 24, uncompressedSize);
  writeU16(view, 28, nameBytes.byteLength);
  writeU16(view, 30, 0);
  writeU16(view, 32, 0);
  writeU16(view, 34, 0);
  writeU16(view, 36, 0);
  writeU32(view, 38, 0);
  writeU32(view, 42, localHeaderOffset);
  header.set(nameBytes, 46);
  return header;
}

function createEndOfCentralDirectoryRecord({
  centralDirectoryOffset,
  centralDirectorySize,
  entryCount,
}: {
  readonly centralDirectoryOffset: number;
  readonly centralDirectorySize: number;
  readonly entryCount: number;
}): Uint8Array {
  const record = new Uint8Array(22);
  const view = new DataView(record.buffer);
  writeU32(view, 0, 0x06054b50);
  writeU16(view, 4, 0);
  writeU16(view, 6, 0);
  writeU16(view, 8, entryCount);
  writeU16(view, 10, entryCount);
  writeU32(view, 12, centralDirectorySize);
  writeU32(view, 16, centralDirectoryOffset);
  writeU16(view, 20, 0);
  return record;
}

function assertZipEntry(entry: ZipEntry) {
  if (entry.name.length === 0 || entry.name.includes("\\")) {
    throw new Error(`Invalid ZIP entry name: ${entry.name}`);
  }
  if (entry.data.byteLength > 0xffffffff) {
    throw new Error(`ZIP entry is too large: ${entry.name}`);
  }
}

function readCrc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc = (CRC32_TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function copyToBlobPart(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function createCrc32Table(): Uint32Array {
  const table = new Uint32Array(256);
  for (let index = 0; index < table.length; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
}

function readDosTime(date: Date): number {
  return (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
}

function readDosDate(date: Date): number {
  return ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
}

function writeU16(view: DataView, offset: number, value: number) {
  view.setUint16(offset, value, true);
}

function writeU32(view: DataView, offset: number, value: number) {
  view.setUint32(offset, value >>> 0, true);
}

const CRC32_TABLE = createCrc32Table();
