import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './play.css';
import App from './App';
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () =>
    navigator.serviceWorker
      .register(process.env.PUBLIC_URL + '/sw.js')
      .catch(() => console.warn('オフライン用の保存に失敗しました。')),
  );
}
