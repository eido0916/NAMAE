import test from 'node:test';
import assert from 'node:assert/strict';
import { latinReading, romanizeKana } from '../src/lib/latin-reading';

test('non-Japanese searches show Latin readings for supported name scripts', () => {
  assert.equal(latinReading('JP', 'えま'), 'Ema');
  assert.equal(latinReading('JP', '静', [], 'しずか'), 'Shizuka');
  assert.equal(latinReading('KR', '현준'), 'Hyeonjun');
  assert.equal(latinReading('RU', 'Ольга'), 'Olga');
  assert.equal(latinReading('CN', '若汐', ['Ruòxī', 'Ruoxi']), 'Ruòxī');
  assert.equal(latinReading('US', 'Michael'), undefined);
});

test('kana conversion handles combinations and leaves unknown readings unclaimed', () => {
  assert.equal(romanizeKana('ジョン'), 'Jon');
  assert.equal(romanizeKana('つむぎ'), 'Tsumugi');
  assert.equal(romanizeKana('ポール'), 'Pooru');
  assert.equal(romanizeKana('瑛真'), undefined);
  assert.equal(latinReading('TH', 'ชญานิษฐ์'), undefined);
});
