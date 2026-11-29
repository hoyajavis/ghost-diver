// @vitest-environment happy-dom
import '@testing-library/jest-dom/vitest';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { OnboardingCallout } from '../OnboardingCallout';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('OnboardingCallout', () => {
  it('renders a compact role="note" banner with accessible dismiss button and calls onDismiss', () => {
    const onDismiss = vi.fn();
    render(
      <OnboardingCallout
        calloutId="LOGIC_SHIELD"
        seenCallouts={[]}
        onDismiss={onDismiss}
      />
    );

    const note = screen.getByRole('note', { name: /Logic Shield tip/i });
    expect(note).toBeInTheDocument();
    expect(note).toHaveTextContent(/Crack every shield layer/i);
    expect(note.className).not.toContain('animate-pulse');
    expect(note.className).not.toContain('animate-bounce');

    const dismissBtn = screen.getByRole('button', { name: /Dismiss Logic Shield tip/i });
    expect(dismissBtn.className).toContain('min-h-9');
    expect(dismissBtn.className).toContain('min-w-9');

    fireEvent.click(dismissBtn);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledWith('LOGIC_SHIELD');
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('hides immediately when calloutId is already in seenCallouts', () => {
    render(
      <OnboardingCallout
        calloutId="BLUE_CACHE"
        seenCallouts={['BLUE_CACHE']}
        onDismiss={vi.fn()}
      />
    );

    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('supports standalone local dismiss when seenCallouts and onDismiss are omitted', () => {
    render(<OnboardingCallout calloutId="NEURAL_SCAR" />);

    expect(screen.getByRole('note', { name: /Neural Scar tip/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Dismiss Neural Scar tip/i }));
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('returns null safely for prototype keys such as toString or constructor', () => {
    const { container: toStringContainer } = render(
      <OnboardingCallout calloutId={'toString' as never} />
    );
    expect(toStringContainer.firstChild).toBeNull();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();

    const { container: constructorContainer } = render(
      <OnboardingCallout calloutId={'constructor' as never} />
    );
    expect(constructorContainer.firstChild).toBeNull();
  });
});
