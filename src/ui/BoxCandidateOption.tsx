import React from 'react';
import { useT } from '../content/i18n';
import { useGame, useResting } from '../state/gameStore';
import { useSettings } from '../state/settings';

export function BoxCandidateOption() {
  const t = useT();
  const resting = useResting();
  const focusCandidatesOnReview = useSettings((s) => s.focusCandidatesOnReview);
  const highlightBoxCandidates = useSettings((s) => s.highlightBoxCandidates);
  const boxCandidateCount = useSettings((s) => s.boxCandidateCount);
  const autoSingle = useSettings((s) => s.relaxEnabled && s.relaxAutoSingle);

  return (
    <div className="board-review-options" inert={resting ? '' : undefined}>
      <div className="box-candidate-option">
        <label>
          <input type="checkbox" checked={highlightBoxCandidates}
            onChange={(e) => useSettings.getState().set({ highlightBoxCandidates: e.target.checked })} />
          {t('Highlight candidate positions in boxes')}
        </label>
        <div className="box-candidate-stepper">
          <input type="text" readOnly role="spinbutton" inputMode="none"
            aria-label={t('Candidate positions per box')}
            aria-valuemin={2} aria-valuemax={4} aria-valuenow={boxCandidateCount}
            value={boxCandidateCount}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
              e.preventDefault();
              useSettings.getState().set({ boxCandidateCount: Math.max(2, Math.min(4,
                boxCandidateCount + (e.key === 'ArrowUp' ? 1 : -1))) as 2 | 3 | 4 });
            }} />
          <div>
            <button type="button" aria-label={t('Increase candidate count')} disabled={boxCandidateCount === 4}
              onClick={() => useSettings.getState().set({ boxCandidateCount: (boxCandidateCount + 1) as 2 | 3 | 4 })}>▴</button>
            <button type="button" aria-label={t('Decrease candidate count')} disabled={boxCandidateCount === 2}
              onClick={() => useSettings.getState().set({ boxCandidateCount: (boxCandidateCount - 1) as 2 | 3 | 4 })}>▾</button>
          </div>
        </div>
      </div>
      <div className="box-candidate-option">
        <label>
          <input type="checkbox" checked={focusCandidatesOnReview}
            onChange={(e) => useSettings.getState().set({ focusCandidatesOnReview: e.target.checked })} />
          {t('Focus candidates while reviewing or building chains')}
        </label>
      </div>
      <div className="box-candidate-option">
        <label>
          <input type="checkbox" checked={autoSingle}
            onChange={(e) => {
              if (e.target.checked) useSettings.getState().set({ relaxAutoSingle: true });
              useGame.getState().setRelaxEnabled(e.target.checked);
            }} />
          {t('Auto single box/cell')}
        </label>
      </div>
    </div>
  );
}
