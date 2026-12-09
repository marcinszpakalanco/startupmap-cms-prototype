import React from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { ProgressCircle } from './ProgressCircle.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

// Serenity Button over the React Aria Button (get_component "Button"): variant, tone, size, isSquare (off: the pill; RQ-066), isPending.
// Press motion Feedback/Press; isPending swaps the label for ProgressCircle with Feedback/Pending.
export function Button({ variant = 'solid', tone = 'primary', size = 'm', isSquare = false, isPending = false, pendingLabel, className, children, ...props }) {
  return (
    <AriaButton
      {...props}
      isPending={isPending}
      className={({ isFocusVisible }) =>
        cx('srn-button', `srn-button--${variant}-${tone}`, `srn-size-${size}`, isSquare && 'srn-button--square', 'text-label-medium', 'motion-feedback-press', isFocusVisible && 'effect-focus-neutral', className)
      }
    >
      <span className="motion-feedback-pending">
        <span data-motion-part="label" className="srn-button-label">{children}</span>
        <span data-motion-part="spinner"><ProgressCircle label={pendingLabel || 'Loading'} isHidden={!isPending} /></span>
      </span>
    </AriaButton>
  );
}

// Serenity Button: Icon, an icon-only Button; aria-label names it.
export function ButtonIcon({ variant = 'ghost', tone = 'secondary', size = 'xs', className, children, ...props }) {
  return (
    <AriaButton
      {...props}
      className={({ isFocusVisible }) => cx('srn-button-icon', `srn-button-icon--${variant}-${tone}`, `srn-icon-size-${size}`, 'motion-feedback-press', isFocusVisible && 'effect-focus-neutral', className)}
    >
      {children}
    </AriaButton>
  );
}
