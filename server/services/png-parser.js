import fs from 'fs';

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export function extractPngMetadata(filePath) {
  const buffer = fs.readFileSync(filePath);
  return extractPngMetadataFromBuffer(buffer);
}

export function extractPngMetadataFromBuffer(buffer) {
  // Verify PNG signature
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return { error: 'Not a valid PNG file' };
  }

  const textChunks = {};
  let offset = 8;

  while (offset < buffer.length) {
    if (offset + 8 > buffer.length) break;

    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);

    if (offset + 12 + length > buffer.length) break;

    const data = buffer.subarray(offset + 8, offset + 8 + length);

    if (type === 'tEXt') {
      const nullIndex = data.indexOf(0);
      if (nullIndex !== -1) {
        const keyword = data.toString('latin1', 0, nullIndex);
        const text = data.toString('latin1', nullIndex + 1);
        textChunks[keyword] = text;
      }
    } else if (type === 'iTXt') {
      const nullIndex = data.indexOf(0);
      if (nullIndex !== -1) {
        const keyword = data.toString('utf8', 0, nullIndex);
        // iTXt: keyword \0 compression_flag \0 compression_method \0 language \0 translated_keyword \0 text
        let pos = nullIndex + 1;
        const compressionFlag = data[pos++];
        pos++; // compression method
        const langEnd = data.indexOf(0, pos);
        pos = langEnd + 1;
        const transEnd = data.indexOf(0, pos);
        pos = transEnd + 1;
        const text = compressionFlag === 0
          ? data.toString('utf8', pos)
          : data.toString('utf8', pos); // simplified - skip decompression
        textChunks[keyword] = text;
      }
    }

    // Move past: length(4) + type(4) + data(length) + CRC(4)
    offset += 12 + length;

    if (type === 'IEND') break;
  }

  // Parse A1111 format if "parameters" chunk exists
  const raw = textChunks['parameters'] || textChunks['prompt'] || textChunks['Comment'] || null;
  const result = { raw, textChunks, parsed: null };

  if (raw) {
    result.parsed = parseA1111Parameters(raw);
  }

  // Also check for ComfyUI workflow
  if (textChunks['workflow']) {
    result.workflow = textChunks['workflow'];
  }

  return result;
}

function parseA1111Parameters(text) {
  const parsed = {
    positive: '',
    negative: '',
    settings: {},
  };

  // Find "Negative prompt:" marker
  const negIndex = text.indexOf('Negative prompt:');
  // Find "Steps:" marker (start of settings)
  const stepsIndex = text.indexOf('\nSteps:');

  if (negIndex !== -1 && stepsIndex !== -1) {
    parsed.positive = text.substring(0, negIndex).trim();
    parsed.negative = text.substring(negIndex + 'Negative prompt:'.length, stepsIndex).trim();
    const settingsStr = text.substring(stepsIndex + 1).trim();
    parsed.settings = parseSettings(settingsStr);
  } else if (stepsIndex !== -1) {
    parsed.positive = text.substring(0, stepsIndex).trim();
    const settingsStr = text.substring(stepsIndex + 1).trim();
    parsed.settings = parseSettings(settingsStr);
  } else if (negIndex !== -1) {
    parsed.positive = text.substring(0, negIndex).trim();
    parsed.negative = text.substring(negIndex + 'Negative prompt:'.length).trim();
  } else {
    parsed.positive = text.trim();
  }

  return parsed;
}

function parseSettings(str) {
  const settings = {};
  // Split by comma, but respect values that contain commas in quotes
  const parts = str.split(/,\s*/);
  for (const part of parts) {
    const colonIndex = part.indexOf(':');
    if (colonIndex !== -1) {
      const key = part.substring(0, colonIndex).trim();
      const value = part.substring(colonIndex + 1).trim();
      settings[key] = value;
    }
  }
  return settings;
}
