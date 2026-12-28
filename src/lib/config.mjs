import fs from 'node:fs';
import path from 'node:path';
import { readJson } from './util.mjs';

export function loadLocalEnv(root) {
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) return;
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath);
    return;
  }
  const text = fs.readFileSync(envPath, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (!match) continue;
    if (!(match[1] in process.env)) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

export async function loadConfig(root) {
  const config = await readJson(path.join(root, 'config', 'config.json'));
  const directionById = new Map(config.directions.map((direction) => [direction.id, direction]));
  const sourceById = new Map(config.sources.map((source) => [source.id, source]));
  return {
    ...config,
    directionById,
    sourceById,
    root,
  };
}

export function runtimeWithEnv(config) {
  const dataModeEnv = String(process.env.TRACKER_DATA_MODE || '').trim().toLowerCase();
  return {
    ...config.runtime,
    // TRACKER_DATA_MODE=demo|live 可临时覆盖 config.runtime.dataMode（默认配置为 live）
    dataMode: dataModeEnv === 'demo' || dataModeEnv === 'live' ? dataModeEnv : config.runtime.dataMode || 'demo',
    timezone: process.env.TRACKER_TZ || config.runtime.timezone || 'Asia/Shanghai',
  };
}

export function directionName(config, id) {
  return config.directionById.get(id)?.name || id;
}

export function sourceName(config, id) {
  return config.sourceById.get(id)?.name || id;
}
