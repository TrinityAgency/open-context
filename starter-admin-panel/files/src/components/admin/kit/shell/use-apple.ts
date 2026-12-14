'use client';

import { useSyncExternalStore } from 'react';

const still = () => () => {};
const isApple = () => /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

/** On a Mac the palette opens with ⌘K, elsewhere with Ctrl K. The server cannot know, so it draws the latter first. */
export const useApple = (): boolean => useSyncExternalStore(still, isApple, () => false);

type KeyNames = { shellKeyCtrl: string };
export const paletteKeys = (apple: boolean, { shellKeyCtrl }: KeyNames): readonly string[] => [apple ? '⌘' : shellKeyCtrl, 'K'];
export const saveKeys = (apple: boolean, { shellKeyCtrl }: KeyNames): readonly string[] => [apple ? '⌘' : shellKeyCtrl, '↵'];
