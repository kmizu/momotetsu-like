import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import App from './App';

const click = (text: string | RegExp) => fireEvent.click(screen.getByText(text));
beforeEach(() => localStorage.clear());

test('メニューは閉じるボタンとゲームに戻るボタンのどちらでも手番を変えずに閉じられる', () => {
  render(<App />);
  click('はじめから');
  click('出発進行！');
  const saved = localStorage.getItem('rail-stars-v1');
  for (const name of ['閉じる', 'ゲームに戻る']) {
    fireEvent.click(screen.getByLabelText('メニュー'));
    expect(screen.getByRole('dialog', { name: 'メニュー' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('サイコロをふる')).toBeEnabled();
    expect(localStorage.getItem('rail-stars-v1')).toBe(saved);
  }
});

test('タイトルから出発して、サイコロの途中で再開できる', () => {
  render(<App />);
  expect(screen.getByAltText(/れっしゃ大乱闘/)).toBeInTheDocument();
  click('はじめから');
  click('出発進行！');
  expect(screen.getByText(/あかねの番/)).toBeInTheDocument();
  expect(screen.getByText('サイコロをふる')).toBeEnabled();
  click('サイコロをふる');
  const roll = screen.getByText(/のこり/).textContent;
  cleanup();
  render(<App />);
  click('つづきから');
  expect(screen.getByText(/のこり/).textContent).toBe(roll);
  click('行き先を選ぶ');
  expect(screen.getByRole('dialog', { name: /着く駅/ })).toBeInTheDocument();
});

test('席が1つだけでは出発できない', () => {
  render(<App />);
  click('はじめから');
  [2, 3].forEach((i) =>
    fireEvent.change(screen.getByLabelText(i + '人目の操作'), { target: { value: 'none' } }),
  );
  expect(screen.getByText('2人以上選んでね')).toBeDisabled();
});

test('上書きは確認してから。選んだ職業の能力を反映する', () => {
  render(<App />);
  click('はじめから');
  fireEvent.change(screen.getByLabelText('1人目の職業'), { target: { value: 'mage' } });
  click('出発進行！');
  expect(JSON.parse(localStorage.getItem('rail-stars-v1')!).players[0].job).toBe('mage');
  cleanup();
  render(<App />);
  click('はじめから');
  click('出発進行！');
  expect(screen.getByText('上書きして出発')).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('rail-stars-v1')!).players[0].job).toBe('mage');
});
