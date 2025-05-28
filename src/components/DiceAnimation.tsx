import React from 'react';
import './DiceAnimation.css';

interface DiceAnimationProps {
  value: number | null;
  isRolling: boolean;
}

const DiceAnimation: React.FC<DiceAnimationProps> = ({ value, isRolling }) => {
  const dots: { [key: number]: Array<{ x: number; y: number }> } = {
    1: [{ x: 50, y: 50 }],
    2: [{ x: 30, y: 30 }, { x: 70, y: 70 }],
    3: [{ x: 30, y: 30 }, { x: 50, y: 50 }, { x: 70, y: 70 }],
    4: [{ x: 30, y: 30 }, { x: 70, y: 30 }, { x: 30, y: 70 }, { x: 70, y: 70 }],
    5: [{ x: 30, y: 30 }, { x: 70, y: 30 }, { x: 50, y: 50 }, { x: 30, y: 70 }, { x: 70, y: 70 }],
    6: [{ x: 30, y: 25 }, { x: 30, y: 50 }, { x: 30, y: 75 }, { x: 70, y: 25 }, { x: 70, y: 50 }, { x: 70, y: 75 }]
  };

  const displayValue = isRolling ? Math.floor(Math.random() * 6) + 1 : (value || 1);

  return (
    <div className={`dice-container ${isRolling ? 'rolling' : ''}`}>
      <div className="dice">
        <svg width="100" height="100" viewBox="0 0 100 100">
          <rect width="100" height="100" rx="15" fill="white" stroke="#333" strokeWidth="2"/>
          {dots[displayValue]?.map((dot, index) => (
            <circle
              key={index}
              cx={dot.x}
              cy={dot.y}
              r="8"
              fill="#333"
              className="dice-dot"
            />
          ))}
        </svg>
      </div>
    </div>
  );
};

export default DiceAnimation;