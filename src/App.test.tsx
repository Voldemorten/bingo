import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import App from './App';

jest.mock('react-ga', () => ({ initialize: () => {}, pageview: () => {} }));

const picked = (container: HTMLElement) => Array.from(container.querySelectorAll('.picked')).map(e => e.textContent)

test('draws all 90 numbers once each, keeps them on the front page trip, and resets', () => {
  // without motion the ball comes out at once
  window.matchMedia = (() => ({ matches: true })) as any;
  HTMLCanvasElement.prototype.getContext = (() => null) as any;
  window.alert = jest.fn();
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
