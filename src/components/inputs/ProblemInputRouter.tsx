import React from 'react';
import { InputType } from '../../types';
import { AlgebraExprInput } from './AlgebraExprInput';
import { CombatActionBar, CombatActionBarProps } from './CombatActionBar';
import { CoordinateGrid } from '../CoordinateGrid';
import { DefaultInput } from './DefaultInput';
import { FractionInput } from './FractionInput';
import { MultipleChoiceInput } from './MultipleChoiceInput';
import { OrderedPairInput } from './OrderedPairInput';
import { RelationshipInput } from './RelationshipInput';
import { SciNotationInput } from './SciNotationInput';
import { SlopeInterceptInput } from './SlopeInterceptInput';

interface Props {
  choices?: string[];
  multiSelectOptions?: string[];
  currentInputType: InputType;
  includeInclusiveRelationship?: boolean;
  input: string;
  setInput: React.Dispatch<React.SetStateAction<string>>;
  selectedOptions: string[];
  onToggleOption: (option: string) => void;
  fractionInput: { num: string; den: string };
  setFractionInput: React.Dispatch<React.SetStateAction<{ num: string; den: string }>>;
  fractionFocus: 'num' | 'den';
  setFractionFocus: React.Dispatch<React.SetStateAction<'num' | 'den'>>;
  onSubmit: (overrideInput?: string) => void;
  disabled: boolean;
  actionBarProps?: Omit<CombatActionBarProps, 'orientation'>;
}

export const ProblemInputRouter: React.FC<Props> = ({
  choices,
  multiSelectOptions,
  currentInputType,
  includeInclusiveRelationship = false,
  input,
  setInput,
  selectedOptions,
  onToggleOption,
  fractionInput,
  setFractionInput,
  fractionFocus,
  setFractionFocus,
  onSubmit,
  disabled,
  actionBarProps,
}) => {
  const renderInputWidget = () => {
    if (choices || multiSelectOptions) {
      return (
        <MultipleChoiceInput
          choices={choices}
          multiSelectOptions={multiSelectOptions}
          selectedOptions={selectedOptions}
          onToggleOption={onToggleOption}
          onSelectChoice={(choice) => {
            setInput(choice);
            onSubmit(choice);
          }}
          onSubmitMultiSelect={() => onSubmit()}
          disabled={disabled}
        />
      );
    }

    if (currentInputType === 'RELATIONSHIP') {
      return (
        <RelationshipInput
          onSelect={(sym) => {
            setInput(sym);
            onSubmit(sym);
          }}
          disabled={disabled}
          includeInclusive={includeInclusiveRelationship}
        />
      );
    }

    if (currentInputType === 'ALGEBRA_EXPR') {
      return (
        <AlgebraExprInput
          slotInput={fractionInput}
          slotFocus={fractionFocus}
          setSlotFocus={setFractionFocus}
          setSlotInput={setFractionInput}
          onSubmit={() => onSubmit()}
          disabled={disabled}
        />
      );
    }

    if (currentInputType === 'RADICAL_EXP') {
      return (
        <SciNotationInput
          slotInput={fractionInput}
          slotFocus={fractionFocus}
          setSlotFocus={setFractionFocus}
          setSlotInput={setFractionInput}
          onSubmit={() => onSubmit()}
          disabled={disabled}
        />
      );
    }

    if (currentInputType === 'SLOPE_INTERCEPT') {
      return (
        <SlopeInterceptInput
          slotInput={fractionInput}
          slotFocus={fractionFocus}
          setSlotFocus={setFractionFocus}
          setSlotInput={setFractionInput}
          onSubmit={() => onSubmit()}
          disabled={disabled}
        />
      );
    }

    if (currentInputType === 'ORDERED_PAIR') {
      return (
        <OrderedPairInput
          slotInput={fractionInput}
          slotFocus={fractionFocus}
          setSlotFocus={setFractionFocus}
          setSlotInput={setFractionInput}
          onSubmit={() => onSubmit()}
          disabled={disabled}
        />
      );
    }

    if (currentInputType === 'FRACTION' || currentInputType === 'RATIO') {
      return (
        <FractionInput
          type={currentInputType}
          fractionInput={fractionInput}
          fractionFocus={fractionFocus}
          setFractionFocus={setFractionFocus}
          setFractionInput={setFractionInput}
          onSubmit={() => onSubmit()}
          disabled={disabled}
        />
      );
    }

    if (currentInputType === 'COORDINATE') {
      return (
        <CoordinateGrid
          value={input}
          onChange={setInput}
          onSubmit={() => onSubmit()}
          disabled={disabled}
        />
      );
    }

    return (
      <DefaultInput
        input={input}
        setInput={setInput}
        currentInputType={currentInputType}
        onSubmit={() => onSubmit()}
        disabled={disabled}
      />
    );
  };

  return (
    <div className="flex flex-col gap-1.5 lg:gap-2">
      {actionBarProps && <CombatActionBar {...actionBarProps} orientation="row" />}
      {renderInputWidget()}
    </div>
  );
};
