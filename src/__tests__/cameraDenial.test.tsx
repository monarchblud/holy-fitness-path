import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SkinView } from '../views/SkinView';
import { useAppState } from '../hooks/useAppState';

function SkinHarness() {
  const app = useAppState();
  return <SkinView app={app} />;
}

describe('SkinView optional camera mirror safety and denial handling', () => {
  beforeEach(() => {
    Object.defineProperty(window.navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });
  });

  it('handles denied camera permission gracefully and keeps private check-in fully usable', async () => {
    const denied = Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' });
    Object.defineProperty(window.navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockRejectedValue(denied),
      },
    });

    const user = userEvent.setup();
    render(<SkinHarness />);

    await user.click(screen.getByRole('button', { name: /open optional live mirror/i }));
    expect(screen.getByText(/before opening your camera/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /start live mirror/i }));

    await waitFor(() => {
      expect(screen.getByText(/camera permission was denied/i)).toBeInTheDocument();
    });

    // Check-in form still works seamlessly without camera
    await user.click(screen.getByRole('button', { name: /dryness/i }));
    await user.type(screen.getByLabelText(/private note/i), 'Mild dryness after wind.');
    await user.click(screen.getByRole('button', { name: /save check-in/i }));
    expect(screen.getByText('Mild dryness after wind.')).toBeInTheDocument();
  }, 15000);

  it('stops all camera tracks when Stop camera is clicked or when leaving the page', async () => {
    const stopMock = vi.fn();
    const fakeStream = {
      getTracks: () => [{ stop: stopMock }],
    } as unknown as MediaStream;

    Object.defineProperty(window.navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue(fakeStream),
      },
    });

    const user = userEvent.setup();
    const { unmount } = render(<SkinHarness />);

    await user.click(screen.getByRole('button', { name: /open optional live mirror/i }));
    await user.click(screen.getByRole('button', { name: /start live mirror/i }));

    const stopBtn = await screen.findByRole('button', { name: /stop camera/i });
    await user.click(stopBtn);
    expect(stopMock).toHaveBeenCalledTimes(1);

    // Re-open and unmount to verify cleanup on navigation away
    await user.click(screen.getByRole('button', { name: /open optional live mirror/i }));
    await user.click(screen.getByRole('button', { name: /start live mirror/i }));
    await screen.findByRole('button', { name: /stop camera/i });
    unmount();
    expect(stopMock.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});
