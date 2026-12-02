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

export const SciNotationInput: React.FC<Props> = (props) => (
  <StructuredSlotInput
    {...props}
    separator="× 10"
    firstSlotLabel="Coefficient slot"
    secondSlotLabel="Exponent slot"
    firstSlotWidthClass="w-20 lg:w-24"
    secondSlotClassName="w-14 lg:w-16 h-8 lg:h-10 -mt-4 text-base lg:text-lg"
    allowDecimalOnFirst={true}
  />
);
