import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { decodeJwt } from '../src/server.js';

const sample =
  'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMiLCJleHAiOjE5OTk5OTk5OTl9.signature';

test('decodes header and payload', () => {
  const r = decodeJwt(sample, 1700000000_000);
  assert.deepEqual(r.header, { alg: 'HS256' });
  assert.deepEqual(r.payload, { sub: '123', exp: 1999999999 });
  assert.equal(r.signature, 'signature');
});

test('reports expired=false when exp is in the future', () => {
  const r = decodeJwt(sample, 1700000000_000);
  assert.equal(r.expired, false);
});

test('reports expired=true when exp is in the past', () => {
  const r = decodeJwt(sample, 9999999999_000);
  assert.equal(r.expired, true);
});

test('reports expired=null when exp is missing', () => {
  // header.payload.sig with no `exp` in payload.
  const t = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig';
  const r = decodeJwt(t);
  assert.equal(r.expired, null);
});

test('rejects non-JWT inputs', () => {
  assert.throws(() => decodeJwt('not.a.jwt.really'));
  assert.throws(() => decodeJwt('only.two'));
  assert.throws(() => decodeJwt(''));
});

test('handles base64url segments without padding', () => {
  // payload base64url with no padding char.
  const t =
    'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyIjoiYSJ9.x';
  const r = decodeJwt(t);
  assert.deepEqual(r.payload, { user: 'a' });
});

test('rejects a payload that is a JSON array, not an object', () => {
  const hdr = Buffer.from('{"alg":"none"}', 'utf8').toString('base64url');
  const arr = Buffer.from('[1,2,3]', 'utf8').toString('base64url');
  assert.throws(() => decodeJwt(`${hdr}.${arr}.sig`), /payload is not a JSON object/);
});

test('rejects a header that is a JSON primitive, not an object', () => {
  const num = Buffer.from('42', 'utf8').toString('base64url');
  const payload = Buffer.from('{"sub":"1"}', 'utf8').toString('base64url');
  assert.throws(() => decodeJwt(`${num}.${payload}.sig`), /header is not a JSON object/);
});
