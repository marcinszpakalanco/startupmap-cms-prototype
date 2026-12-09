import React from 'react';
import { TextField as AriaTextField, Label, Input, Group, Text, FieldError } from 'react-aria-components';

const cx = (...a) => a.filter(Boolean).join(' ');

// Serenity TextField over the React Aria TextField (get_component "TextField"): label, size, isInvalid with the
// FieldError, and a Suffix after the value. The box is the Group: Surface/Default, Stroke/Control, Field/Default effect.
export function TextField({ label, description, placeholder, size = 'm', errorMessage, isInvalid, suffix, inputRef, playError, className, ...props }) {
  return (
    <AriaTextField {...props} isInvalid={isInvalid} className={cx('srn-field', 'motion-feedback-error', className)} data-motion-play={playError || undefined}>
      {label && <Label className="text-label-medium srn-field-label">{label}</Label>}
      <Group className={({ isFocusWithin, isInvalid: inv }) => cx('srn-field-group', `srn-size-${size}`, isFocusWithin ? (inv ? 'effect-focus-danger' : 'effect-focus-neutral') : (inv ? 'effect-field-invalid' : 'effect-field-default'))}>
        <Input ref={inputRef} placeholder={placeholder} className="srn-input text-body-large" />
        {suffix && <span className="srn-field-suffix">{suffix}</span>}
      </Group>
      {description && <Text slot="description" className="srn-field-description text-body-small">{description}</Text>}
      <FieldError className="srn-field-error text-body-small">{errorMessage}</FieldError>
    </AriaTextField>
  );
}
