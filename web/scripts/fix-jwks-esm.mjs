import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

// https://github.com/auth0/node-jwks-rsa/issues/507
// Vercel's Node loader cannot require ESM. Keep jose 6 and import it asynchronously.
const require = createRequire(import.meta.url);
const directory = path.dirname(require.resolve('jwks-rsa/package.json'));
const metadata = JSON.parse(await readFile(path.join(directory, 'package.json'), 'utf8'));
assert.equal(metadata.version, '4.1.0', 'Review the jwks-rsa compatibility repair after an upgrade.');
const replacement = "const jose = await import('jose');";
for (const [relative, edits] of [
  ['src/utils.js', [
    ['async function retrieveSigningKeys(jwks) {', `async function retrieveSigningKeys(jwks) {\n  ${replacement}`],
  ]],
  ['src/integrations/passport.js', [
    ['return function secretProvider(req, rawJwtToken, cb) {', 'return async function secretProvider(req, rawJwtToken, cb) {'],
    ['try {\n      decoded = {', `try {\n      ${replacement}\n      decoded = {`],
  ]],
]) {
  const file = path.join(directory, relative);
  let source = await readFile(file, 'utf8');
  if (source.includes(replacement)) continue;
  assert.equal(source.split("const jose = require('jose');").length, 2);
  source = source.replace("const jose = require('jose');\n", '');
  for (const [before, after] of edits) {
    assert.equal(source.split(before).length, 2);
    source = source.replace(before, after);
  }
  await writeFile(file, source);
}
console.log('The jwks-rsa ESM compatibility repair is ready.');
