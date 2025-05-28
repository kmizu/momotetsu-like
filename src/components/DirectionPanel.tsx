import React from 'react';
import './DirectionPanel.css';

interface DirectionPanelProps {
  onDirectionClick: (direction: 'up' | 'down' | 'left' | 'right') => void;
  disabled?: boolean;
}

const DirectionPanel: React.FC<DirectionPanelProps> = ({ onDirectionClick, disabled = false }) => {
  return (
    <div className="direction-panel">
      <h3>方向キー</h3>
      <div className="direction-controls">
        <button 
          className="direction-button up"
          onClick={() => onDirectionClick('up')}
          disabled={disabled}
        >
          ↑
        </button>
        <div className="direction-middle">
          <button 
            className="direction-button left"
            onClick={() => onDirectionClick('left')}
            disabled={disabled}
          >
            ←
          </button>
          <div className="direction-center"></div>
          <button 
            className="direction-button right"
            onClick={() => onDirectionClick('right')}
            disabled={disabled}
          >
            →
          </button>
        </div>
        <button 
          className="direction-button down"
          onClick={() => onDirectionClick('down')}
          disabled={disabled}
        >
          ↓
        </button>
      </div>
      <p className="direction-hint">
        キーボードの矢印キーでも操作可能
      </p>
    </div>
  );
};

export default DirectionPanel;