import { describe, expect, it } from 'vitest';

import { checkAssessQuery, handleAssess, type PronunciationScorer } from './src/assess';
import { assessScoredWord, pageFromScores, scoresFromAzure } from '../src/core/agent/pronunciation';

const AZURE = {
  RecognitionStatus: 'Success',
  NBest: [{ Confidence: 0.92, Words: [
    { Word: 'the', PronunciationAssessment: { AccuracyScore: 95, ErrorType: 'None' } },
    { Word: 'cat', PronunciationAssessment: { AccuracyScore: 18, ErrorType: 'Mispronunciation' } },
    { Word: 'naps', PronunciationAssessment: { AccuracyScore: 0, ErrorType: 'Omission' } },
  ] }],
};

describe('children’s read-aloud scoring (decided in LEON’s code)', () => {
  it('parses Azure detailed output into scored words', () => {
    const r = scoresFromAzure(AZURE);
    expect(r.confidence).toBe(0.92);
    expect(r.words.map((w) => w.error)).toEqual(['None', 'Mispronunciation', 'Omission']);
    expect(scoresFromAzure({}).words).toEqual([]);
  });

  it('is generous on success and strict on failure; omissions are never errors', () => {
    const { words, confidence } = scoresFromAzure(AZURE);
    expect(assessScoredWord('the', words, confidence).outcome).toBe('correct');
    expect(assessScoredWord('cat', words, confidence).outcome).toBe('incorrect');
    // The same low score with a less confident capture is only "uncertain".
    expect(assessScoredWord('cat', words, 0.6).outcome).toBe('uncertain');
    expect(assessScoredWord('naps', words, confidence).outcome).toBe('uncertain');
    expect(assessScoredWord('dog', words, confidence).outcome).toBe('uncertain');
    expect(assessScoredWord('cat', [{ word: 'cat', accuracy: 45, error: 'Mispronunciation' }], 0.95).outcome).toBe('uncertain');
  });

  it('page feedback marks only well-read words as heard', () => {
    const { words } = scoresFromAzure(AZURE);
    const r = pageFromScores('The cat naps.', words);
    expect(r.heard).toEqual([true, false, false]);
    expect(r.outcome).toBe('unclear');
  });

  it('the gateway accepts only short lesson/book text and real audio', async () => {
    expect(checkAssessQuery('/v1/assess?locale=fr-FR&text=' + encodeURIComponent('Le chat dort.')).ok).toBe(true);
    expect(checkAssessQuery('/v1/assess?locale=fr-FR&text=' + encodeURIComponent('call 0612')).ok).toBe(false);
    expect(checkAssessQuery('/v1/assess?locale=it-IT&text=ciao').ok).toBe(false);
    const scorer: PronunciationScorer = { score: async () => scoresFromAzure(AZURE) };
    const ok = await handleAssess('/v1/assess?locale=en-US&text=the%20cat%20naps', Buffer.alloc(4000), scorer, async (b) => b);
    expect(ok.status).toBe(200);
    expect((ok.body.words as unknown[]).length).toBe(3);
    expect((await handleAssess('/v1/assess?locale=en-US&text=cat', Buffer.alloc(10), scorer, async (b) => b)).status).toBe(400);
    const down: PronunciationScorer = { score: async () => Promise.reject(new Error('x')) };
    expect((await handleAssess('/v1/assess?locale=en-US&text=cat', Buffer.alloc(4000), down, async (b) => b)).status).toBe(502);
  });
});
