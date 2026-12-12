import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

test('タイトルから出発すると盤面と手番が表示される', () => {
  render(<App />);
  expect(screen.getByText('れっしゃ大乱闘')).toBeInTheDocument();
  fireEvent.click(screen.getByText('しゅっぱつ進行！'));
  expect(screen.getByText(/あかね の番/)).toBeInTheDocument();
  expect(screen.getByText('サイコロをふる')).toBeEnabled();
  fireEvent.click(screen.getByText('サイコロをふる'));
  expect(screen.getByText(/のこり/)).toBeInTheDocument();
});

test('席が1つだけでは出発できない', () => {
  render(<App />);
  screen.getAllByText('なし').slice(1, 3).forEach(b => fireEvent.click(b));
  expect(screen.getByText('しゅっぱつ進行！')).toBeDisabled();
});
