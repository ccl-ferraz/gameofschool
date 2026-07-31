import React from 'react';
import './BotaoAlternativa.module.css';

export default function BotaoAlternativa({ texto, onClick, status }) {
  // 'status' pode ser: 'default', 'correto', 'incorreto'
  return (
    <button 
      className={`btn-alternativa ${status}`} 
      onClick={onClick}
    >
      {texto}
    </button>
  );
}