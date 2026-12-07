import { buildAskAnswers, CUSTOM_ANSWER_KEY } from '../askAnswers';
import type { AskQuestion } from '../handler';

const questions: AskQuestion[] = [
  {
    question: 'Choose processing method',
    multiSelect: false,
    options: [{ label: 'continue' }, { label: 'stop' }],
  },
];

test('buildAskAnswers requires every question to have an answer', () => {
  expect(buildAskAnswers(questions, {}, {})).toBeNull();
});

test('buildAskAnswers replaces the custom marker with trimmed user input', () => {
  expect(buildAskAnswers(
    questions,
    { 0: new Set([CUSTOM_ANSWER_KEY]) },
    { 0: 'deal with it later' },
  )).toEqual({ 'Choose processing method': 'deal with it later' });
});

test('buildAskAnswers rejects an empty custom answer', () => {
  expect(buildAskAnswers(
    questions,
    { 0: new Set([CUSTOM_ANSWER_KEY]) },
    { 0: '   ' },
  )).toBeNull();
});
