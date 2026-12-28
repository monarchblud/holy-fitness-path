import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import App from '../App';

describe('offline resilience, onboarding skip, and safety guarantees', () => {
  it('stays usable offline, displays saved guidance, and lets user skip onboarding', async () => {
    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      value: false,
    });

    const user = userEvent.setup();
    render(<App />);

    // Onboarding appears and can be skipped
    expect(screen.getByRole('dialog', { name: /welcome to daily path/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /skip for now/i }));

    // Offline banner is visible and core Today view works
    expect(screen.getByText(/offline mode active/i)).toBeInTheDocument();
    expect(screen.getByText(/choose what fits today/i)).toBeInTheDocument();
    expect(screen.getByText(/rest is a valid choice/i)).toBeInTheDocument();

    // Navigate to Resources and verify saved guidance stays available offline
    await user.click(screen.getAllByRole('button', { name: /^resources$/i })[0]);
    expect(screen.getByText(/offline — showing saved guidance/i)).toBeInTheDocument();
    expect(screen.getByText(/acne: tips for managing/i)).toBeInTheDocument();

    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      value: true,
    });
  });

  it('contains no appearance scoring, symmetry grading, pore detection, or weight/calorie trackers in UI code', () => {
    const viewDir = path.resolve(process.cwd(), 'src/views');
    const domainDir = path.resolve(process.cwd(), 'src/domain');
    const allFiles = [
      ...fs.readdirSync(viewDir).map((f) => path.join(viewDir, f)),
      ...fs.readdirSync(domainDir).map((f) => path.join(domainDir, f)),
    ];

    const forbiddenPatterns = [
      /attractiveness\s*score/i,
      /symmetry\s*(grade|score|rating)/i,
      /pore\s*detection/i,
      /skin\s*tone\s*rank/i,
      /jaw\s*manipulation/i,
      /bmi\s*calculator/i,
      /calorie\s*(counter|tracker|goal|deficit)/i,
      /target\s*weight/i,
      /streak\s*lost/i,
      /leaderboard/i,
    ];

    for (const file of allFiles) {
      let text = fs.readFileSync(file, 'utf8');
      if (path.basename(file) === 'storage.ts') {
        text = text.replace(/const DISALLOWED_KEYS = new Set\(\[[\s\S]*?\]\);/, '');
      }
      if (path.basename(file) === 'voiceCommands.ts') {
        text = text.replace(/const APPEARANCE_OR_WEIGHT_PATTERN =[\s\S]*?\/i;/, '');
      }
      for (const pattern of forbiddenPatterns) {
        expect(text, `Unexpected match ${pattern} in ${path.basename(file)}`).not.toMatch(pattern);
      }
    }
  });
});
