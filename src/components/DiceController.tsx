import React from 'react';
import DiceAnimation from './DiceAnimation';
import './DiceController.css';

interface DiceControllerProps {
  diceValue: number | null;
  remainingSteps: number;
  isRolling: boolean;
  isMoving: boolean;
  onRollDice: () => void;
}

const DiceController: React.FC<DiceControllerProps> = ({
  diceValue,
  remainingSteps,
  isRolling,
  isMoving,
  onRollDice
}) => {
  const getButtonText = () => {
    if (isRolling) return 'サイコロを振っています...';
    if (isMoving) return `残り ${remainingSteps} 歩`;
    return 'サイコロを振る';
  };

  return (
    <div className="dice-controller">
      <DiceAnimation 
        value={diceValue}
        isRolling={isRolling}
      />
      <button 
        onClick={onRollDice} 
        disabled={isRolling || isMoving}
        className="dice-button"
      >
        {getButtonText()}
      </button>
      {isMoving && (
        <div className="movement-info">
          <p>移動可能な駅を選んでください</p>
          <p className="steps-info">出た目: {diceValue} / 残り: {remainingSteps} 歩</p>
        </div>
      )}
    </div>
  );
};

export default DiceController;