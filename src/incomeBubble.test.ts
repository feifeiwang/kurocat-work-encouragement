import assert from 'node:assert/strict';
import test from 'node:test';
import { getIncomeBubbleBottom, getIncomeBubbleTheme } from './incomeBubble.js';
import {
  INCOME_BUBBLE_CANVAS_WIDTH,
  getIncomeBubbleCanvasHeight,
  getIncomeBubbleCanvasLayout,
} from './incomeBubbleCanvas.js';

test('bubble position stays inside normal and minimum-size pet windows', () => {
  for (const [windowHeight, bubbleHeight] of [[440, 60], [100, 60], [88, 56], [660, 70]]) {
    const bottom = getIncomeBubbleBottom(windowHeight, bubbleHeight);
    const top = windowHeight - bottom - bubbleHeight;
    assert.ok(top >= 4, `top should be visible for ${windowHeight}px window`);
    assert.ok(bottom >= 4, `bottom should be visible for ${windowHeight}px window`);
  }
  assert.ok(Math.abs(getIncomeBubbleBottom(440, 60) - 376) < 1e-9);
});

test('canvas bubble is narrow and stays inside the Windows 7 presenter window', () => {
  assert.equal(INCOME_BUBBLE_CANVAS_WIDTH, 138);
  assert.equal(getIncomeBubbleCanvasHeight(true), 51);
  for (const [width, height] of [[260, 410], [420, 440], [100, 88]]) {
    for (const hasPurchase of [false, true]) {
      const layout = getIncomeBubbleCanvasLayout(width, height, hasPurchase);
      assert.ok(layout.left >= 4);
      assert.ok(layout.top >= 4);
      assert.ok(layout.left + layout.width <= width - 4 + 1e-9);
      assert.ok(layout.top + layout.height <= height - 4 + 1e-9);
    }
  }
});

test('bubble palette follows black, ragdoll, fish and custom cats', () => {
  const black = getIncomeBubbleTheme({ id: 'black', furColor: '#141314', accentColor: '#d2f244', accentSideColor: '#8cb014' });
  const ragdoll = getIncomeBubbleTheme({ id: 'ragdoll', furColor: '#fbf9f3', accentColor: '#7ac7ff', accentSideColor: '#4690d8' });
  const fish = getIncomeBubbleTheme({ id: 'dafeiyu', furColor: '#2957a4', accentColor: '#5cc8ff', accentSideColor: '#2563eb' });
  const custom = getIncomeBubbleTheme({ id: 'custom', furColor: '#d98c45', accentColor: '#ffd166', accentSideColor: '#a85b13' });

  assert.equal(black.text, '#f5f8ed');
  assert.equal(ragdoll.text, '#252830');
  assert.equal(custom.text, '#252830');
  assert.notEqual(black.surface, ragdoll.surface);
  assert.notEqual(black.surface, fish.surface);
  assert.notEqual(fish.surface, custom.surface);
  assert.ok(ragdoll.border.startsWith('rgba(122, 199, 255'));
  assert.ok(fish.border.startsWith('rgba(92, 200, 255'));
});
