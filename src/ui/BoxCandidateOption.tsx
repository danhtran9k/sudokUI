import React from 'react';
import { useT } from '../content/i18n';
import { useGame, useResting } from '../state/gameStore';
import { useSettings } from '../state/settings';
import { RELAX_STEP, clampRelaxStep } from '../config/relax';

export function BoxCandidateOption() {
  const t = useT();
  const resting = useResting();
  const focusCandidatesOnReview = useSettings((s) => s.focusCandidatesOnReview);
  const highlightBoxCandidates = useSettings((s) => s.highlightBoxCandidates);
  const boxCandidateCount = useSettings((s) => s.boxCandidateCount);
  const lineCounts = useSettings((s) => s.lineCounts);
  const lineCountMax = useSettings((s) => s.lineCountMax);
  const lineHighlight = useSettings((s) => s.lineHighlight);
  const autoSingle = useSettings((s) => s.relaxEnabled && s.relaxAutoSingle);
  const relaxStepMs = useSettings((s) => clampRelaxStep(s.relaxStepMs ?? RELAX_STEP.max));
  const setStep = (ms: number) => useSettings.getState().set({ relaxStepMs: clampRelaxStep(ms) });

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
          <input type="checkbox" checked={lineCounts}
            onChange={(e) => useSettings.getState().set({ lineCounts: e.target.checked })} />
          {t('Auto count row/col')}
        </label>
        <div className="line-count-controls">
          <label className="line-count-highlight">
            {t('Highlight')}
            <select value={lineHighlight} disabled={!lineCounts}
              onChange={(e) => useSettings.getState().set({ lineHighlight: e.target.value as 'none' | 'row' | 'col' | 'corner' })}>
              <option value="none">{t('None')}</option>
              <option value="row">{t('Row')}</option>
              <option value="col">{t('Col')}</option>
              <option value="corner">{t('Corner')}</option>
            </select>
          </label>
        <div className="box-candidate-stepper">
          <input type="text" readOnly role="spinbutton" inputMode="none"
            aria-label={t('Auto count row/col')}
            aria-valuemin={2} aria-valuemax={3} aria-valuenow={lineCountMax}
            value={lineCountMax}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
              e.preventDefault();
              useSettings.getState().set({ lineCountMax: e.key === 'ArrowUp' ? 3 : 2 });
            }} />
          <div>
            <button type="button" aria-label={t('Increase candidate count')} disabled={lineCountMax === 3}
              onClick={() => useSettings.getState().set({ lineCountMax: 3 })}>▴</button>
            <button type="button" aria-label={t('Decrease candidate count')} disabled={lineCountMax === 2}
              onClick={() => useSettings.getState().set({ lineCountMax: 2 })}>▾</button>
          </div>
        </div>
        </div>
      </div>
      <div className="box-candidate-option">
        <label>
          <input type="checkbox" checked={focusCandidatesOnReview}
            onChange={(e) => useSettings.getState().set({ focusCandidatesOnReview: e.target.checked })} />
          {t('Show entered digits in candidate colour')}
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
        <div className="box-candidate-stepper relax-step-stepper">
          <input type="text" readOnly role="spinbutton" inputMode="none"
            aria-label={t('Time per auto single (ms)')}
            aria-valuemin={RELAX_STEP.min} aria-valuemax={RELAX_STEP.max} aria-valuenow={relaxStepMs}
            value={relaxStepMs}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
              e.preventDefault();
              setStep(relaxStepMs + (e.key === 'ArrowUp' ? RELAX_STEP.step : -RELAX_STEP.step));
            }} />
          <div>
            <button type="button" aria-label={t('Increase auto single time')} disabled={relaxStepMs >= RELAX_STEP.max}
              onClick={() => setStep(relaxStepMs + RELAX_STEP.step)}>▴</button>
            <button type="button" aria-label={t('Decrease auto single time')} disabled={relaxStepMs <= RELAX_STEP.min}
              onClick={() => setStep(relaxStepMs - RELAX_STEP.step)}>▾</button>
          </div>
        </div>
      </div>
    </div>
  );
}
