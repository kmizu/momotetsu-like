import React from 'react';
import './DirectionalControl.css';

interface DirectionalControlProps {
  onDirectionClick: (direction: 'up' | 'down' | 'left' | 'right') => void;
  disabled?: boolean;
}

const DirectionalControl: React.FC<DirectionalControlProps> = ({ onDirectionClick, disabled = false }) => {
  return (
    <div className="directional-control">
      <button
        className="direction-button direction-up"
        onClick={() => onDirectionClick('up')}
        disabled={disabled}
        aria-label="Move up"
      >
        ↑
      </button>
      <div className="direction-row">
        <button
          className="direction-button direction-left"
          onClick={() => onDirectionClick('left')}
          disabled={disabled}
          aria-label="Move left"
        >
          ←
        </button>
        <div className="direction-center"></div>
        <button
          className="direction-button direction-right"
          onClick={() => onDirectionClick('right')}
          disabled={disabled}
          aria-label="Move right"
        >
          →
        </button>
      </div>
      <button
        className="direction-button direction-down"
        onClick={() => onDirectionClick('down')}
        disabled={disabled}
        aria-label="Move down"
      >
        ↓
      </button>
    </div>
  );
};

export default DirectionalControl;