export type ProfileMetric = 'power' | 'heartRate' | 'pace';

export type EncodedSkylineChart = string | readonly string[];

const METRIC_BY_TYPE: Readonly<Record<number, ProfileMetric>> = {
  1: 'power',
  2: 'heartRate',
  3: 'pace',
};

const TYPE_FIELD_NUMBER = 5;

export function skylineChartMetric(
  encoded: EncodedSkylineChart | null | undefined,
): ProfileMetric | null {
  const text = typeof encoded === 'string' ? encoded : encoded?.[0];
  const bytes = text ? base64Bytes(text) : null;
  const type = bytes ? lastVarintField(bytes, TYPE_FIELD_NUMBER) : null;

  return type === null ? null : (METRIC_BY_TYPE[type] ?? null);
}

const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;

function base64Bytes(text: string): number[] | null {
  if (!BASE64.test(text) || text.length % 4 === 1) return null;

  const digits = text.replace(/=+$/, '');
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;

  for (const digit of digits) {
    buffer = ((buffer << 6) | BASE64_ALPHABET.indexOf(digit)) & 0xffff;
    bits += 6;

    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }

  return bytes;
}

const WIRE_TYPE = { varint: 0, fixed64: 1, lengthDelimited: 2, fixed32: 5 };

const FIXED_WIDTH_BYTES: Readonly<Record<number, number>> = {
  [WIRE_TYPE.fixed64]: 8,
  [WIRE_TYPE.fixed32]: 4,
};

function lastVarintField(bytes: number[], fieldNumber: number): number | null {
  const reader = { bytes, offset: 0 };
  let found: number | null = null;

  while (reader.offset < bytes.length) {
    const tag = readVarint(reader);

    if (tag === null) return null;

    const wireType = tag % 8;
    const field = Math.floor(tag / 8);

    if (wireType === WIRE_TYPE.varint) {
      const value = readVarint(reader);

      if (value === null) return null;

      if (field === fieldNumber) found = value;
    } else {
      const length =
        wireType === WIRE_TYPE.lengthDelimited
          ? readVarint(reader)
          : (FIXED_WIDTH_BYTES[wireType] ?? null);

      if (length === null || reader.offset + length > bytes.length) {
        return null;
      }

      reader.offset += length;
    }
  }

  return found;
}

const MAX_VARINT_BYTES = 10;

function readVarint(reader: {
  bytes: number[];
  offset: number;
}): number | null {
  let value = 0;

  for (let index = 0; index < MAX_VARINT_BYTES; index++) {
    const byte = reader.bytes[reader.offset];

    if (byte === undefined) return null;

    reader.offset += 1;
    value += (byte & 0x7f) * 2 ** (7 * index);

    if (byte < 0x80) return value;
  }

  return null;
}
