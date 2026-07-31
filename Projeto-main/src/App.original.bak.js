import './App.css';
import React, { useState, useEffect, useMemo } from 'react';
import { bancoPerguntas } from './perguntas.js';
import Timer from './components/Timer.jsx';
import somAcerto from './Sounds/somAcerto.mp3';
import somErro from './Sounds/somErro.mp3';
import somFundo from './Sounds/somFundo.mp3';
import logoJogo from './logo-pacto-1.png';

// 1. Definição dos pesos de pontuação por nível
const PESOS_PONTUACAO = {
  facil: 10,
  normal: 20,
  dificil: 30
};

const TEMPO_MAXIMO = 90;

const embaralharArray = (array) => {
  const novoArray = [...array];
  for (let i = novoArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [novoArray[i], novoArray[j]] = [novoArray[j], novoArray[i]];
  }
  return novoArray;
};

export default function JogoQuiz() {
  // 2. Estados de Configuração e Usuário
  const [nomeJogador, setNomeJogador] = useState('');
  const [mostrarStart, setMostrarStart] = useState(true);
  const [nivelSelecionado, setNivelSelecionado] = useState(null); 
  const [perguntasFiltradas, setPerguntasFiltradas] = useState([]);
  const [ranking, setRanking] = useState([]);
  const [abaRanking, setAbaRanking] = useState('facil');

  // 3. Estados de Progresso do Jogo
  const [indicePerguntaAtual, setIndicePerguntaAtual] = useState(0);
  const [respostaSelecionada, setRespostaSelecionada] = useState(null); 
  const [revelarResposta, setRevelarResposta] = useState(false); 
  //3.1 Pontuação com base no tempo
  const [pontuacao, setPontuacao] = useState(0); // Agora armazena os pontos acumulados, não apenas acertos
  const [tempoRestante, setTempoRestante] = useState(TEMPO_MAXIMO);
  const [jogoConcluido, setJogoConcluido] = useState(false);
  

  // 4. Carregar o ranking do localStorage ao iniciar o app
  useEffect(() => {
    const rankingSalvo = localStorage.getItem('quiz_espacial_ranking');
    if (rankingSalvo) {
      setRanking(JSON.parse(rankingSalvo));
    }
  }, []);

  // 5. Filtra, embaralha e limita a 10 perguntas
  useEffect(() => {
    
    if (nivelSelecionado) {
      const filtradas = bancoPerguntas.filter(p => p.nivel === nivelSelecionado);
      const embaralhadas = embaralharArray(filtradas);
      
      // .slice(0, 10) garante que o jogo pegue apenas 10 perguntas do bolo embaralhado
      setPerguntasFiltradas(embaralhadas.slice(0, 10));
      
      // Resetar estados para a partida
      setIndicePerguntaAtual(0);
      setPontuacao(0);
      setTempoRestante(TEMPO_MAXIMO);
      setJogoConcluido(false);
      setRevelarResposta(false);
      setRespostaSelecionada(null);
    }
  }, [nivelSelecionado]);

  const perguntaAtual = perguntasFiltradas[indicePerguntaAtual];

  const alternativasEmbaralhadas = useMemo(() => {
    return perguntaAtual ? embaralharArray(perguntaAtual.alternativas) : [];
  }, [perguntaAtual]);

  //5.1 Controle de áudio
  const iniciarMusicaFundo = () => {
    const musica = new Audio(somFundo);
    musica.loop = true;
    musica.volume = 0.2;
    musica.play();
  };

  // 6. Lógica de clique aplicando o PESO do nível
  const handleAlternativaClique = (alternativa) => {
    if (revelarResposta) return; 

    setRespostaSelecionada(alternativa);
    setRevelarResposta(true);
  //6.1 Logica de pontuacao com tempo
    if (alternativa.correta) {
      // Toca o som de acerto
      new Audio(somAcerto).play();
  const pontosMaximosDaPergunta = PESOS_PONTUACAO[nivelSelecionado];

  const pontosGanhos = Math.round(
    (tempoRestante / TEMPO_MAXIMO) * pontosMaximosDaPergunta
  );
    setPontuacao(prev => prev + pontosGanhos);
    } else {
      // Toca o som de erro
      new Audio(somErro).play();
    } 
};

  // 7. Avançar e salvar no ranking se o jogo acabar
  const handleProximaPergunta = () => {
    setRespostaSelecionada(null);
    setRevelarResposta(false);

    const proximoIndice = indicePerguntaAtual + 1;
    if (proximoIndice < perguntasFiltradas.length) {
      setIndicePerguntaAtual(proximoIndice);
    } else {
      // O Jogo acabou! Vamos atualizar o ranking antes de mudar de tela
      const novoRegistro = {
        nome: nomeJogador.trim() || 'Astronauta Anônimo',
        pontos: pontuacao,
        nivel: nivelSelecionado,
        data: new Date().toLocaleDateString('pt-BR')
      };

      // Adiciona o novo, ordena do maior para o menor e pega os 5 melhores
      const rankingAtualizado = [...ranking, novoRegistro];

      setRanking(rankingAtualizado);
      localStorage.setItem('quiz_espacial_ranking', JSON.stringify(rankingAtualizado));
      setAbaRanking(nivelSelecionado); 
      setJogoConcluido(true);

    }
  };

  const reiniciarJogo = () => {
    setNivelSelecionado(null);
    setMostrarStart(true);
    setAbaRanking('facil');
    // Mantém o nome do jogador para ele não ter que digitar de novo se quiser outra partida
  };
    // Formata o tempo para que o usuario veja 1:30
    function formatarTempo(segundos) {
    const minutos = Math.floor(segundos / 60);
    const segundosRestantes = segundos % 60;

    return `${minutos}:${segundosRestantes.toString().padStart(2, "0")}`;
  }

  // ==========================================
  // RENDERIZAÇÃO DAS TELAS
  // ==========================================
  // TELA 0: Tela de Start
  if (mostrarStart) {
    return (
      <div className="tela-start">
        <div className="logo-container">
          <img src={logoJogo} className="logo-emblema" alt="Logo do Jogo" />
          <h1 className="logo-titulo">QUIZ:<br/><span className="titulo-destaque">QUEBRANDO O CICLO</span></h1>
          <p className="logo-subtitulo">Tema: Enfrentamento à Violência contra a Mulher</p>
        </div>
        
        <button onClick={() => setMostrarStart(false)} className="btn-iniciar-jogo">
          Iniciar Jogo
        </button>
      </div>
    );
  }
  // TELA A: Menu Inicial com Input de Nome
  if (!nivelSelecionado) {
    return (
      <div className="menu-espacial">
        <h1>Selecione sua Dificuldade de enfrentamento</h1>
        <p>Tema: Enfrentamento à Violência contra a Mulher</p>
        
        {/* Campo para o nome do jogador */}
        <div className="campo-jogador">
          <input 
            type="text" 
            placeholder="Digite seu Nome" 
            value={nomeJogador}
            onChange={(e) => setNomeJogador(e.target.value)}
            maxLength={15}
          />
        </div>

        <div className="botoes-nivel">
          <button onClick={() => { setNivelSelecionado('facil'); iniciarMusicaFundo(); }} className="btn-nivel facil">
            Nível Fácil (Fácil - 10pts)
          </button>
          <button onClick={() => { setNivelSelecionado('normal'); iniciarMusicaFundo(); }} className="btn-nivel normal">
            Nível Normal (Normal - 20pts)
          </button>
          <button onClick={() => { setNivelSelecionado('dificil'); iniciarMusicaFundo(); }} className="btn-nivel dificil">
            Nível Díficil (Direito - 30pts)
          </button>
        </div>
      </div>
    );
  }

  // TELA B: Fim de jogo com exibição do RANKING
  if (jogoConcluido) {
    const rankingFiltrado = ranking
      .filter(item => item.nivel === abaRanking)
      .sort((a, b) => b.pontos - a.pontos)
      .slice(0, 5);

    return (
      <div className="tela-resultado">
        <h2>Parabéns, {nomeJogador || 'Astronauta'}!</h2>
        <p className="pontos-finais">Sua pontuação nesta partida: <span>{pontuacao}</span> pontos ({nivelSelecionado.toUpperCase()})</p>
        
        {/* Tabela de Ranking Holográfica com Abas */}
        <div className="container-ranking">
          <h3>🏆 QUADRO DE RECORDES</h3>
          
          {/* Seletores das Abas */}
          <div className="abas-ranking">
            <button 
              className={`aba-btn ${abaRanking === 'facil' ? 'ativa-facil' : ''}`}
              onClick={() => setAbaRanking('facil')}
            >
              Fácil (Fácil)
            </button>
            <button 
              className={`aba-btn ${abaRanking === 'normal' ? 'ativa-normal' : ''}`}
              onClick={() => setAbaRanking('normal')}
            >
              Normal (Normal)
            </button>
            <button 
              className={`aba-btn ${abaRanking === 'dificil' ? 'ativa-dificil' : ''}`}
              onClick={() => setAbaRanking('dificil')}
            >
              Difícil (Difícil)
            </button>
          </div>

          <table className="tabela-ranking">
            <thead>
              <tr>
                <th>Pos</th>
                <th>Jogador</th>
                <th>Pontos</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {rankingFiltrado.length > 0 ? (
                rankingFiltrado.map((player, index) => {
                  // Destaca a linha se for a pontuação que o jogador acabou de fazer
                  const ehPontuacaoAtual = player.nome === nomeJogador && player.pontos === pontuacao && player.nivel === nivelSelecionado;
                  
                  return (
                    <tr key={index} className={ehPontuacaoAtual ? 'linha-atual' : ''}>
                      <td>{index + 1}º</td>
                      <td>{player.nome}</td>
                      <td className={`txt-${abaRanking}`}>{player.pontos} pts</td>
                      <td className="data-ranking">{player.data}</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', color: '#888', padding: '20px' }}>
                    Nenhum registro nesta dificuldade ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <button onClick={reiniciarJogo} className="btn-reiniciar">
          Jogar Novamente
        </button>
      </div>
    );
  }

  // TELA C: Interface Principal do Quiz
  return (
    <div className="painel-quiz">
      <Timer 
        key={indicePerguntaAtual}
        tempoMaximo={TEMPO_MAXIMO}
        pausado={revelarResposta}
        onTick={setTempoRestante}
        onTimeOut={handleProximaPergunta}
      />
      <div className="status-quiz">
        <span>Jogador: {nomeJogador || 'Astronauta'}</span>
        <span>Pontos: {pontuacao}</span>
        <span>Tempo: {formatarTempo(tempoRestante)}</span>
        <span>Questão: {indicePerguntaAtual + 1}/{perguntasFiltradas.length}</span>
      </div>

      {perguntaAtual && (
        <>
          <h2 className="texto-pergunta">{perguntaAtual.pergunta}</h2>
          
          <div className="lista-alternativas">
            {alternativasEmbaralhadas.map((alt, index) => {
              let classeStatus = '';
              if (revelarResposta) {
                if (alt.correta) classeStatus = 'correto'; 
                else if (respostaSelecionada === alt) classeStatus = 'incorreto'; 
              }

              return (
                <button
                  key={index}
                  disabled={revelarResposta}
                  className={`btn-alternativa ${classeStatus}`}
                  onClick={() => handleAlternativaClique(alt)}
                >
                  {alt.texto}
                </button>
              );
            })}
          </div>

          {revelarResposta && (
            <div className="painel-explicacao">
              <p><strong>Fundamentação:</strong> {perguntaAtual.explicacao}</p>
              <button onClick={handleProximaPergunta} className="btn-avancar">
                {indicePerguntaAtual + 1 === perguntasFiltradas.length ? "Ver Recordes" : "Próxima Pergunta →"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
