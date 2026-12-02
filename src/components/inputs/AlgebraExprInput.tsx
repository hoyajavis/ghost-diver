import React from 'react';
import { StructuredSlotInput } from './StructuredSlotInput';

interface Props {
  slotInput: { num: string; den: string };
  slotFocus: 'num' | 'den';
  setSlotFocus: React.Dispatch<React.SetStateAction<'num' | 'den'>>;
  setSlotInput: React.Dispatch<React.SetStateAction<{ num: string; den: string }>>;
  onSubmit: () => void;
  disabled?: boolean;
}

export const AlgebraExprInput: React.FC<Props> = (props) => (
  <StructuredSlotInput
    {...props}
    separator="(x +"
    suffix=")"
    firstSlotLabel="Outer factor slot"
    secondSlotLabel="Inner constant slot"
  />
);
