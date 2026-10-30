import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const destination = path.join(root, 'public/engine/stockfish19-v0.5.0');
const dependency = path.join(root, 'node_modules/@lichess-org/stockfish-web');
await mkdir(destination, { recursive: true });
for (const filename of ['sf_19_smallnet.js', 'sf_19_smallnet.wasm', 'LICENSE']) {
  await copyFile(path.join(dependency, filename), path.join(destination, filename));
}
const network = 'nn-61e7af4bb97d.nnue';
const sha = (data) => createHash('sha256').update(data).digest('hex');
async function download(name, url, expectedPrefix) {
  const target = path.join(destination, name);
  let data;
  try { data = await readFile(target); } catch { /* Download a missing asset. */ }
  if (!data || (expectedPrefix && !sha(data).startsWith(expectedPrefix))) {
    const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
    if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
    data = Buffer.from(await response.arrayBuffer());
    if (expectedPrefix && !sha(data).startsWith(expectedPrefix)) throw new Error(`${name}: checksum mismatch`);
    await writeFile(target, data);
  }
  return { filename: name, source: url, bytes: data.length, sha256: sha(data) };
}
const files = [];
files.push(await download(network, `https://tests.stockfishchess.org/api/nn/${network}`, '61e7af4bb97d51eeeb25d322916f86513b5cd3a827ce189c98c6e31946f99e5b'));
files.push(await download('stockfish-web-v0.5.0-source.tar.gz', 'https://codeload.github.com/lichess-org/stockfish-web/tar.gz/refs/tags/v0.5.0', '3a5e2bad8deea02800dfbc2f06e18dfb726f81e843c51b5be6bdd643518bc132'));
files.push(await download('stockfish-edb0d9db-source.tar.gz', 'https://codeload.github.com/official-stockfish/Stockfish/tar.gz/edb0d9db', '2755bb313256c317dd0612087b2c676380a17a10ebf191beffd151b1374439cf'));
await writeFile(path.join(destination, 'provenance.json'), JSON.stringify({ package: '@lichess-org/stockfish-web', version: '0.5.0', target: 'sf_19_smallnet', stockfishBase: 'edb0d9db', files }, null, 2) + '\n');
await writeFile(path.join(destination, 'SOURCE.txt'), `Stockfish 19 smallnet, @lichess-org/stockfish-web 0.5.0\n\nEngine: Stockfish sf_19 at edb0d9db, with the sf_19_smallnet patches\nfrom lichess-org/stockfish-web v0.5.0. NNUE: ${network}.\n\nCorresponding source archives, patches, build configuration and license\nare available next to this file. Extract stockfish-web-v0.5.0-source.tar.gz\nand follow its README.md and build.py instructions for sf_19_smallnet.\nThe unmodified Stockfish base is stockfish-edb0d9db-source.tar.gz.\n\nhttps://github.com/lichess-org/stockfish-web/tree/v0.5.0\nhttps://github.com/official-stockfish/Stockfish/tree/edb0d9db\n\nRokirovka does not modify the engine or its NNUE network.\n`);
console.log(`Stockfish 19 smallnet ready: ${files[0].bytes} NNUE bytes (SHA-256 verified).`);
