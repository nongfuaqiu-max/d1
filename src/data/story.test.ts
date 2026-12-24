import test from 'node:test';
import assert from 'node:assert/strict';

import { createAudioAdapter } from '../adapters/audio';
import { createStorageAdapter, type StorageBackend } from '../adapters/storage';
import {
  ENDING_LIST,
  FEED_START_NODE_ID,
  STORY_NODES,
  analyzeStoryGraph,
  resolveNodeChoice,
} from './story';
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  SAFE_AREA,
  UI_RECTS,
  clientToLogical,
  computeViewportTransform,
  hitTestRect,
  isRectWithinSafeArea,
  meetsMinHitTarget,
  type Rect,
} from '../engine/layout';

test('story graph has zero dangling references and reaches all 5 distinct endings in 4-5 steps', () => {
  const analysis = analyzeStoryGraph();
  assert.deepEqual(analysis.danglingReferences, []);
  assert.equal(ENDING_LIST.length, 5);
  assert.equal(analysis.reachableEndings.length, 5);
  assert.ok(
    analysis.minStepsToEnding >= 4,
    `Expected >= 4 steps to ending, got ${analysis.minStepsToEnding}`,
  );
  assert.ok(
    analysis.maxStepsToEnding <= 5,
    `Expected <= 5 steps to ending, got ${analysis.maxStepsToEnding}`,
  );
});

test('timeout choice resolves to valid default branch with non-empty timeout feedback', () => {
  for (const node of Object.values(STORY_NODES)) {
    const res = resolveNodeChoice(node.id, null);
    assert.equal(res.timedOut, true);
    assert.ok(res.feedbackText.length > 0);
    assert.ok(res.nextNodeId !== null || res.endingId !== null);
  }
});

test('feed start node is 3-second hook with two distinct branches', () => {
  const startNode = STORY_NODES[FEED_START_NODE_ID];
  assert.equal(startNode.timerSeconds, 3.0);
  const resA = resolveNodeChoice(FEED_START_NODE_ID, 0);
  const resB = resolveNodeChoice(FEED_START_NODE_ID, 1);
  assert.notEqual(resA.nextNodeId, resB.nextNodeId);
});

test('all interactive Canvas buttons satisfy >= 88x88 hit target and safe area constraints', () => {
  const interactiveRects: Array<[string, Rect]> = [
    ['muteButton', UI_RECTS.muteButton],
    ['galleryButton', UI_RECTS.galleryButton],
    ['choice_0', UI_RECTS.choiceButtons[0]],
    ['choice_1', UI_RECTS.choiceButtons[1]],
    ['endingReplayButton', UI_RECTS.endingReplayButton],
    ['endingGalleryButton', UI_RECTS.endingGalleryButton],
    ['galleryBackButton', UI_RECTS.galleryBackButton],
    ['galleryStartButton', UI_RECTS.galleryStartButton],
    ...UI_RECTS.galleryCards.map((r, i): [string, Rect] => [`galleryCard_${i}`, r]),
  ];

  for (const [name, rect] of interactiveRects) {
    assert.equal(
      meetsMinHitTarget(rect),
      true,
      `${name} (${rect.w}x${rect.h}) must be >= 88x88`,
    );
    assert.equal(
      isRectWithinSafeArea(rect),
      true,
      `${name} (${rect.x},${rect.y},${rect.w},${rect.h}) must be inside safe area [${SAFE_AREA.minX}..${SAFE_AREA.maxX}, ${SAFE_AREA.minY}..${SAFE_AREA.maxY}]`,
    );
  }

  // 核心文本区也避开顶部 140、底部 220、右侧 110
  assert.equal(isRectWithinSafeArea(UI_RECTS.dialogueBox), true);
  assert.equal(isRectWithinSafeArea(UI_RECTS.timerBar), true);
  assert.equal(isRectWithinSafeArea(UI_RECTS.endingCard), true);
});

test('viewport coordinate transform maps screen center to logical 360x780', () => {
  const transform = computeViewportTransform(1440, 900);
  const logical = clientToLogical(720, 450, { left: 0, top: 0, width: 1440, height: 900 }, transform);
  assert.ok(Math.abs(logical.x - LOGICAL_WIDTH / 2) < 0.01);
  assert.ok(Math.abs(logical.y - LOGICAL_HEIGHT / 2) < 0.01);
  assert.equal(hitTestRect(100, 1100, UI_RECTS.choiceButtons[0]), true);
});

test('storage adapter deduplicates unlocked endings and persists mute state', () => {
  const mem = new Map<string, string>();
  const backend: StorageBackend = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => mem.set(k, v),
    removeItem: (k) => {
      mem.delete(k);
    },
  };
  const storage = createStorageAdapter(backend);
  assert.deepEqual(storage.getUnlockedEndings(), []);

  storage.unlockEnding('dawn');
  storage.unlockEnding('dawn');
  storage.unlockEnding('golden_egg');
  assert.deepEqual(storage.getUnlockedEndings(), ['dawn', 'golden_egg']);
  assert.equal(storage.load().playCount, 3);
  assert.equal(storage.hasEnding('golden_egg'), true);

  storage.setMuted(true);
  assert.equal(storage.load().muted, true);
});

test('audio adapter respects mute toggle without throwing', () => {
  const audio = createAudioAdapter(false);
  audio.play('heartbeat');
  assert.equal(audio.getLastPlayed(), 'heartbeat');

  audio.toggleMute();
  assert.equal(audio.isMuted(), true);
  audio.play('scream');
  assert.equal(audio.getLastPlayed(), 'heartbeat');
});
