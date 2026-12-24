import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import App from './App';

jest.mock('react-ga', () => ({ initialize: () => {}, pageview: () => {} }));

const picked = (container: HTMLElement) => Array.from(container.querySelectorAll('.picked')).map(e => e.textContent)

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  // without motion the ball comes out at once
  window.matchMedia = (() => ({ matches: true })) as any;
  HTMLCanvasElement.prototype.getContext = (() => null) as any;
  window.alert = jest.fn();
});

test('draws all 90 numbers once each, keeps them on the front page trip, and resets', () => {
  const { getByText, container } = render(<App />);
  fireEvent.click(getByText('Bingo board'));

  fireEvent.click(getByText('Draw number'));
  expect(picked(container)).toEqual([container.querySelector('.lastDrawnBall')!.textContent]);

  fireEvent.click(getByText('Go to front page'));
  fireEvent.click(getByText('Bingo board'));
  expect(picked(container)).toEqual([container.querySelector('.lastDrawnBall')!.textContent]);

  for (let i = 1; i < 90; i++) fireEvent.click(getByText('Draw number'));
  expect(new Set(picked(container)).size).toBe(90);

  fireEvent.click(getByText('Draw number'));
  expect(window.alert).toHaveBeenCalled();
  expect(picked(container)).toEqual([]);
  fireEvent.click(getByText('Draw number'));
  expect(picked(container).length).toBe(1);
});

test('a reload keeps the board, and a reset stays reset', () => {
  let app = render(<App />);
  const reload = () => { app.unmount(); app = render(<App />); };
  fireEvent.click(app.getByText('Bingo board'));
  fireEvent.click(app.getByText('Draw number'));
  fireEvent.click(app.getByText('Hide cage'));
  fireEvent.click(app.getByText('Draw number'));
  const drawn = picked(app.container);
  expect(drawn.length).toBe(2);

  reload();
  expect(picked(app.container)).toEqual(drawn);
  expect(app.container.querySelector('canvas')).toBeNull();

  fireEvent.click(app.getByText('Reset'));
  fireEvent.click(app.getByText('Reset board'));
  reload();
  expect(picked(app.container)).toEqual([]);
});

test('a reload keeps the cards and marks until you ask for new cards', () => {
  let app = render(<App />);
  const reload = () => { app.unmount(); app = render(<App />); };
  const serials = () => Array.from(app.container.querySelectorAll('.serialNo')).map(e => e.textContent);
  fireEvent.click(app.getByText('Bingo card'));
  const numbers = app.container.querySelectorAll('.number');
  fireEvent.click(numbers[0]);
  fireEvent.click(numbers[20]);
  fireEvent.click(numbers[20]);
  const before = [serials(), picked(app.container)];
  expect(before[1]).toEqual([numbers[0].textContent]);

  reload();
  expect([serials(), picked(app.container)]).toEqual(before);

  window.confirm = () => false;
  fireEvent.click(app.getByText('New cards'));
  expect(serials()).toEqual(before[0]);
  window.confirm = () => true;
  fireEvent.click(app.getByText('New cards'));
  expect(serials()).not.toEqual(before[0]);
  expect(picked(app.container)).toEqual([]);
});

test('space draws, but not while typing a serial number', () => {
  const { getByText, getByPlaceholderText, container } = render(<App />);
  fireEvent.click(getByText('Bingo board'));
  fireEvent.keyDown(getByText('Reset'), { key: ' ' });
  expect(picked(container).length).toBe(1);
  fireEvent.keyDown(getByPlaceholderText('Serial number'), { key: ' ' });
  expect(picked(container).length).toBe(1);
});
