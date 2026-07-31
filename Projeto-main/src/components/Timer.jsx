import { useState, useEffect } from 'react';
import './Timer.css';

const Timer = ({ tempoMaximo = 90, onTimeOut, onTick, pausado = false }) => {
  //guarda quantos segundos ainda restam no timer
  const [tempoRestante, setTempoRestante] = useState(tempoMaximo);

  useEffect(() => {
    // Sempre que o timer reinicia ele volta para o tempo máximo, ou seja, 90 segundos
    setTempoRestante(tempoMaximo);

    // Envia o tempo inicial para o appjs para ele conseguir calcular a pontuação
    if (onTick) {
      onTick(tempoMaximo);
    }
  }, [tempoMaximo, onTick]);

  useEffect(() => {
    // Se o jogador já respondeu, o timer fica pausado
    if (pausado) return;

    // Quando o tempo chega a zero, chama a função que passa para a próxima pergunta
    if (tempoRestante <= 0) {
      if (onTimeOut) {
        onTimeOut();
      }
      return;
    }

    // Diminui o tempo em 1 segundo a cada intervalo
    const intervalo = setInterval(() => {
      setTempoRestante((tempoAnterior) => {
        const novoTempo = tempoAnterior - 1;

        // Atualiza o Appjs com o tempo restante atual
        if (onTick) {
          onTick(novoTempo);
        }

        return novoTempo;
      });
    }, 1000);

    // Limpa o intervalo para evitar bugs ou contagem duplicada
    return () => clearInterval(intervalo);
  }, [tempoRestante, pausado, onTimeOut, onTick]);

  // Transforma os segundos em formato de minutos e segundos, exemplo: 1:30
  const minutos = Math.floor(tempoRestante / 60);
  const segundos = tempoRestante % 60;
  const tempoFormatado = `${minutos}:${segundos.toString().padStart(2, '0')}`;

  // O tempo agora é exibido na barra superior (campo "Tempo").
  // Este componente cuida apenas da CONTAGEM; por isso não desenha nada na tela.
  void tempoFormatado;
  return null;
};

export default Timer;
