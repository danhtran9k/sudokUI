import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useGame } from '../src/state/gameStore';
import { useSettings } from '../src/state/settings';
import { Grid } from '../src/ui/Grid';
import { EMPTY_CHAIN, type Chain } from '../src/engine/chainTrainer';

function render(focus: boolean, selection: number[], armedDigit: number | null = null, chain: Chain | null = null) {
  const cells = Array.from({ length: 81 }, () => ({
    value: 0, given: false, corner: 0, center: 0, excluded: 0, colors: [] as number[]
  }));
  cells[0] = { ...cells[0], value: 1, given: true };
  cells[1].value = 2;
  cells[2].corner = 2;
  Object.assign(useGame.getInitialState(), {
    cells, selection, armedDigit, hint: null, chain, paused: false, won: false, autoCandidates: false
  });
  Object.assign(useSettings.getInitialState(), {
    focusCandidatesOnReview: focus, highlightSameDigit: true, digitTints: true, showConflicts: false
  });
  return renderToStaticMarkup(React.createElement(Grid));
}

const enteredDigit = (markup: string) => markup.match(/<text[^>]*font-size="58"[^>]*>2<\/text>/)![0];

describe('candidate review focus', () => {
  it('quiets entered digits during review even with digit tints enabled', () => {
    const markup = render(true, [1]);
    expect(enteredDigit(markup)).toContain('fill="var(--cand)"');
    expect(enteredDigit(markup)).not.toContain('color-mix');
    expect(markup.match(/<text[^>]*font-size="58"[^>]*>1<\/text>/)![0]).toContain('fill="var(--given)"');
    expect(markup).toContain('fill="var(--accent)"');
  });

  it('keeps normal entered colours when disabled or no digit is selected', () => {
    expect(enteredDigit(render(false, [1]))).toContain('fill="var(--entered)"');
    expect(enteredDigit(render(true, []))).toContain('fill="var(--entered)"');
  });

  it('also focuses candidates for number-first review', () => {
    expect(enteredDigit(render(true, [], 2))).toContain('fill="var(--cand)"');
  });

  it('focuses candidates from the start of chain building and after adding nodes', () => {
    for (const chain of [EMPTY_CHAIN, { nodes: [{ cell: 2, digit: 1 }], links: [] } satisfies Chain]) {
      const digit = enteredDigit(render(true, [], null, chain));
      expect(digit).toContain('fill="var(--cand)"');
      expect(digit).not.toContain('color-mix');
    }
  });

  it('keeps chain focus opt-in and restores entered colours after leaving the chain', () => {
    expect(enteredDigit(render(false, [], null, EMPTY_CHAIN))).toContain('fill="var(--entered)"');
    expect(enteredDigit(render(true, []))).toContain('fill="var(--entered)"');
  });
});
