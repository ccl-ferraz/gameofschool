import './App.css';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { bancoPerguntas } from './perguntas.js';
import Timer from './components/Timer.jsx';
import somAcerto from './Sounds/somAcerto.mp3';
import somErro from './Sounds/somErro.mp3';
import somFundo from './Sounds/somFundo.mp3';
// Logo da abertura (tela "toque para continuar")
const logoAbertura = process.env.PUBLIC_URL + '/logo-pacto.svg';
// NOVO: logo do próprio jogo, exibida na tela de start
const logoJogo = process.env.PUBLIC_URL + '/logo-jogo.svg';
// Logo da universidade (UNDF) em versão branca, para o fundo noturno
const logoUniversidade = process.env.PUBLIC_URL + '/logo-undf-branca.png';
// Personagem fixo do jogo: a margarida (avatar da barra do quiz)
const logoMargarida = process.env.PUBLIC_URL + '/margarida.svg';

// 1. Definição dos pesos de pontuação por nível
const PESOS_PONTUACAO = {
  facil: 10,
  normal: 20,
  dificil: 30
};

const TEMPO_MAXIMO = 90;

// NOVO: quantidade inicial de ajudas por partida
const TOTAL_DICAS = 2; // quantas vezes o jogador pode usar "Dica" (50/50)
const TOTAL_PULOS = 2; // quantas perguntas o jogador pode pular

// NOVO: volumes centralizados (0 a 1) para deixar música e efeitos equilibrados.
// A música de fundo é contínua, por isso fica num nível de fundo confortável.
// Os efeitos são pontuais, então ficam um pouco acima, sem estourar.
const VOLUME_MUSICA = 0.35;
const VOLUME_EFEITOS = 0.55;

// Toca um efeito sonoro pontual (acerto/erro) no volume padronizado.
const tocarEfeito = (arquivoSom) => {
  const efeito = new Audio(arquivoSom);
  efeito.volume = VOLUME_EFEITOS;
  efeito.play().catch(() => {});
};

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
  // NOVO: controle de telas por "estado de máquina" (mais fácil de crescer)
  // Valores possíveis: 'splash' | 'start' | 'tutorial' | 'jogo'
  const [tela, setTela] = useState('splash');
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

  // NOVO: estados de áudio (mudo/ligado)
  const [musicaMutada, setMusicaMutada] = useState(false);
  const [efeitosMutados, setEfeitosMutados] = useState(false);
  // NOVO: guarda a mesma instância da música entre renders (não recria a cada clique)
  const musicaFundoRef = useRef(null);

  // NOVO: estados das ajudas (dicas e pulos)
  const [dicasRestantes, setDicasRestantes] = useState(TOTAL_DICAS);
  const [pulosRestantes, setPulosRestantes] = useState(TOTAL_PULOS);
  // guarda os textos das alternativas eliminadas pela dica na pergunta atual
  const [alternativasEliminadas, setAlternativasEliminadas] = useState([]);

  // NOVO: controla o aviso de confirmação ao tentar voltar ao menu
  const [confirmarSaida, setConfirmarSaida] = useState(false);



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
      // NOVO: zera as ajudas a cada nova partida
      setDicasRestantes(TOTAL_DICAS);
      setPulosRestantes(TOTAL_PULOS);
      setAlternativasEliminadas([]);
    }
  }, [nivelSelecionado]);

  const perguntaAtual = perguntasFiltradas[indicePerguntaAtual];

  const alternativasEmbaralhadas = useMemo(() => {
    return perguntaAtual ? embaralharArray(perguntaAtual.alternativas) : [];
  }, [perguntaAtual]);

  //5.1 Controle de áudio
  // ALTERADO: reutiliza a mesma instância de áudio via useRef.
  // Isso evita o bug de músicas sobrepostas ao jogar de novo.
  const iniciarMusicaFundo = () => {
    if (!musicaFundoRef.current) {
      musicaFundoRef.current = new Audio(somFundo);
      musicaFundoRef.current.loop = true;
      musicaFundoRef.current.volume = VOLUME_MUSICA;
    }
    musicaFundoRef.current.muted = musicaMutada; // respeita o botão de mudo
    musicaFundoRef.current.currentTime = 0;
    musicaFundoRef.current.play().catch(() => {});
  };

  // NOVO: para a música (usado ao final do jogo e ao reiniciar)
  const pararMusicaFundo = () => {
    if (musicaFundoRef.current) {
      musicaFundoRef.current.pause();
      musicaFundoRef.current.currentTime = 0;
    }
  };

  // NOVO: liga/desliga a música. Aplica direto na instância que já está tocando.
  const alternarMusica = () => {
    const novoValor = !musicaMutada;
    setMusicaMutada(novoValor);
    if (musicaFundoRef.current) {
      musicaFundoRef.current.muted = novoValor;
    }
  };

  // NOVO: liga/desliga os efeitos sonoros (acerto/erro)
  const alternarEfeitos = () => {
    setEfeitosMutados(prev => !prev);
  };

  // 6. Lógica de clique aplicando o PESO do nível
  const handleAlternativaClique = (alternativa) => {
    if (revelarResposta) return;

    setRespostaSelecionada(alternativa);
    setRevelarResposta(true);
  //6.1 Logica de pontuacao com tempo
    if (alternativa.correta) {
      // Toca o som de acerto (respeitando o mudo de efeitos)
      if (!efeitosMutados) tocarEfeito(somAcerto);
  const pontosMaximosDaPergunta = PESOS_PONTUACAO[nivelSelecionado];

  const pontosGanhos = Math.round(
    (tempoRestante / TEMPO_MAXIMO) * pontosMaximosDaPergunta
  );
    setPontuacao(prev => prev + pontosGanhos);
    } else {
      // Toca o som de erro (respeitando o mudo de efeitos)
      if (!efeitosMutados) tocarEfeito(somErro);
    }
};

  // NOVO: usar uma dica no estilo "50/50".
  // Elimina as alternativas erradas, deixando a correta e apenas uma errada.
  const usarDica = () => {
    // Não permite dica depois de responder, sem dicas restantes ou se já usou nesta pergunta
    if (revelarResposta || dicasRestantes <= 0 || alternativasEliminadas.length > 0) return;

    const erradas = alternativasEmbaralhadas.filter(alt => !alt.correta);
    const erradasEmbaralhadas = embaralharArray(erradas);

    // Mantém uma errada; elimina o restante das erradas
    const eliminar = erradasEmbaralhadas.slice(1).map(alt => alt.texto);

    setAlternativasEliminadas(eliminar);
    setDicasRestantes(prev => prev - 1);
  };

  // NOVO: pular a pergunta atual (não pontua e não revela a resposta)
  const pularPergunta = () => {
    if (revelarResposta || pulosRestantes <= 0) return;
    setPulosRestantes(prev => prev - 1);
    avancarPergunta();
  };

  // ALTERADO: extraí a lógica de "avançar de pergunta" para uma função única,
  // reutilizada tanto pelo botão de próxima quanto pelo pular.
  const avancarPergunta = () => {
    setRespostaSelecionada(null);
    setRevelarResposta(false);
    setAlternativasEliminadas([]); // limpa a dica ao trocar de pergunta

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

      const rankingAtualizado = [...ranking, novoRegistro];

      setRanking(rankingAtualizado);
      localStorage.setItem('quiz_espacial_ranking', JSON.stringify(rankingAtualizado));
      setAbaRanking(nivelSelecionado);
      setJogoConcluido(true);
      pararMusicaFundo(); // NOVO: silencia a música ao terminar
    }
  };

  // 7. Avançar (mantido o nome antigo como "atalho" para não quebrar o Timer)
  const handleProximaPergunta = () => {
    avancarPergunta();
  };

  const reiniciarJogo = () => {
    setNivelSelecionado(null);
    setTela('start'); // ALTERADO: volta para a tela de start
    setAbaRanking('facil');
    setConfirmarSaida(false); // NOVO: garante que o aviso não fique aberto
    pararMusicaFundo(); // NOVO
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

  // TELA SPLASH: abertura só com a logo (avança sozinha ou no clique)
  if (tela === 'splash') {
    return (
      <div className="tela-splash" onClick={() => setTela('start')}>
        <img src={logoAbertura} className="splash-logo" alt="Logo de abertura" />
        <p className="splash-dica">toque para começar</p>
      </div>
    );
  }

  // TELA TUTORIAL: explica as regras do jogo
  if (tela === 'tutorial') {
    return (
      <div className="tela-tutorial">
        <h1 className="tutorial-titulo">Como Jogar</h1>
        <div className="tutorial-cartoes">
          <div className="tutorial-cartao">
            <span className="tutorial-icone" role="img" aria-label="alvo">🎯</span>
            <h3>Objetivo</h3>
            <p>Responda 10 perguntas sobre o enfrentamento à violência contra a mulher e some o máximo de pontos.</p>
          </div>
          <div className="tutorial-cartao">
            <span className="tutorial-icone" role="img" aria-label="relogio">⏱️</span>
            <h3>Tempo e pontos</h3>
            <p>Cada pergunta tem 90 segundos. Quanto mais rápido você acerta, mais pontos ganha. O peso muda conforme o nível.</p>
          </div>
          <div className="tutorial-cartao">
            <span className="tutorial-icone" role="img" aria-label="lampada">💡</span>
            <h3>Dica (50/50)</h3>
            <p>Você tem {TOTAL_DICAS} dicas por partida. Cada dica elimina alternativas erradas e deixa apenas duas opções.</p>
          </div>
          <div className="tutorial-cartao">
            <span className="tutorial-icone" role="img" aria-label="seta">⏭️</span>
            <h3>Pular</h3>
            <p>Não sabe a resposta? Você pode pular até {TOTAL_PULOS} perguntas por partida, sem perder pontos.</p>
          </div>
          <div className="tutorial-cartao">
            <span className="tutorial-icone" role="img" aria-label="som">🔊</span>
            <h3>Áudio</h3>
            <p>Durante o jogo, use os botões no topo para silenciar a música de fundo e os efeitos sonoros de forma independente.</p>
          </div>
          <div className="tutorial-cartao">
            <span className="tutorial-icone" role="img" aria-label="trofeu">🏆</span>
            <h3>Ranking</h3>
            <p>Ao final, sua pontuação entra no quadro de recordes, separado por nível de dificuldade.</p>
          </div>
        </div>
        <button onClick={() => setTela('start')} className="btn-voltar-tutorial">
          Voltar
        </button>
      </div>
    );
  }

  // TELA START: logo + botões de iniciar e tutorial
  if (tela === 'start') {
    return (
      <div className="tela-start">
        {/* Logo da universidade (UNDF) sobre cartão claro para legibilidade no fundo escuro */}
        <div className="chip-universidade">
          <img src={logoUniversidade} className="logo-universidade" alt="Universidade do Distrito Federal (UNDF)" />
        </div>

        <div className="logo-container">
          {/* NOVO: logo do jogo substitui o antigo título em texto */}
          <img src={logoJogo} className="logo-jogo" alt="Quebrando o Ciclo" />
          <p className="logo-subtitulo">Enfrentamento à Violência contra a Mulher</p>
        </div>

        <div className="start-botoes">
          <button onClick={() => setTela('jogo')} className="btn-iniciar-jogo">
            Iniciar Jogo
          </button>
          <button onClick={() => setTela('tutorial')} className="btn-tutorial">
            Como Jogar
          </button>
        </div>
      </div>
    );
  }

  // TELA A: Menu Inicial com Input de Nome
  if (!nivelSelecionado) {
    return (
      <div className="menu-espacial">
        <h1>Selecione sua Dificuldade</h1>
        <p>Enfrentamento à Violência contra a Mulher</p>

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
            Nível Fácil (10pts)
          </button>
          <button onClick={() => { setNivelSelecionado('normal'); iniciarMusicaFundo(); }} className="btn-nivel normal">
            Nível Normal (20pts)
          </button>
          <button onClick={() => { setNivelSelecionado('dificil'); iniciarMusicaFundo(); }} className="btn-nivel dificil">
            Nível Díficil (30pts)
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
          <h3>QUADRO DE RECORDES</h3>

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

      {/* Barra superior: avatar-margarida sobreposto + status */}
      <div className="barra-topo">
        <div className="avatar-margarida">
          <img src={logoMargarida} alt="Margarida" />
        </div>
        <div className="barra-status">
          <div className="status-jogador">
            <span className="rotulo">Jogador:</span>
            <span className="valor">{nomeJogador || 'Astronauta'}</span>
          </div>
          <div className="status-item">
            <span className="icone-status" role="img" aria-label="pontos">★</span>
            <span className="status-texto"><span className="rotulo">Pontos:</span><span className="valor">{pontuacao}</span></span>
          </div>
          <div className="status-item">
            <span className="icone-status" role="img" aria-label="tempo">⏱</span>
            <span className="status-texto"><span className="rotulo">Tempo:</span><span className="valor">{formatarTempo(tempoRestante)}</span></span>
          </div>
          <div className="divisoria-status" />
          <div className="status-item">
            <span className="icone-status" role="img" aria-label="questão">?</span>
            <span className="status-texto"><span className="rotulo">Questão:</span><span className="valor">{indicePerguntaAtual + 1}/{perguntasFiltradas.length}</span></span>
          </div>
        </div>
      </div>

      {/* Botões circulares no canto superior direito */}
      <div className="controles-canto">
        <button
          className={`btn-circular ${musicaMutada ? 'off' : ''}`}
          onClick={alternarMusica}
          title="Ligar ou desligar a música"
          aria-label="Música"
        >
          {musicaMutada ? '🔇' : '♪'}
        </button>
        <button
          className={`btn-circular ${efeitosMutados ? 'off' : ''}`}
          onClick={alternarEfeitos}
          title="Ligar ou desligar os efeitos sonoros"
          aria-label="Efeitos sonoros"
        >
          {efeitosMutados ? '🔈' : '🔊'}
        </button>
        <button
          className="btn-circular finalizar"
          onClick={() => setConfirmarSaida(true)}
          title="Sair da partida e voltar ao menu inicial"
          aria-label="Voltar ao menu inicial"
        >
          ↩
        </button>
      </div>

      {perguntaAtual && (
        <div className="area-pergunta">
          {/* Painel central: pergunta + alternativas */}
          <div className="bloco-pergunta">
            <h2 className="texto-pergunta">{perguntaAtual.pergunta}</h2>

            <div className="lista-alternativas">
              {alternativasEmbaralhadas.map((alt, index) => {
                let classeStatus = '';
                if (revelarResposta) {
                  if (alt.correta) classeStatus = 'correto';
                  else if (respostaSelecionada === alt) classeStatus = 'incorreto';
                }

                const foiEliminada = alternativasEliminadas.includes(alt.texto);

                return (
                  <button
                    key={index}
                    disabled={revelarResposta || foiEliminada}
                    className={`btn-alternativa ${classeStatus} ${foiEliminada ? 'eliminada' : ''}`}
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
          </div>

          {/* Ajudas: círculos saindo da borda direita do painel */}
          {!revelarResposta && (
            <div className="ajudas-borda">
              <button
                className="btn-ajuda-circular dica"
                onClick={usarDica}
                disabled={dicasRestantes <= 0 || alternativasEliminadas.length > 0}
                title={`Dica (${dicasRestantes} restantes)`}
              >
                <span className="ajuda-icone" role="img" aria-label="dica">💡</span>
                <span className="ajuda-contador">{dicasRestantes}</span>
              </button>
              <button
                className="btn-ajuda-circular pular"
                onClick={pularPergunta}
                disabled={pulosRestantes <= 0}
                title={`Pular (${pulosRestantes} restantes)`}
              >
                <span className="ajuda-icone" role="img" aria-label="pular">⏭️</span>
                <span className="ajuda-contador">{pulosRestantes}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Aviso de confirmação ao voltar ao menu (cancela a partida) */}
      {confirmarSaida && (
        <div className="modal-overlay" onClick={() => setConfirmarSaida(false)}>
          <div
            className="modal-caixa"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-confirmar-saida"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="modal-icone" role="img" aria-label="atenção">⚠️</span>
            <h2 id="titulo-confirmar-saida" className="modal-titulo">Voltar ao menu?</h2>
            <p className="modal-texto">
              Se você sair agora, esta partida será cancelada e a sua pontuação não será salva no ranking.
            </p>
            <div className="modal-botoes">
              <button
                className="btn-modal continuar"
                onClick={() => setConfirmarSaida(false)}
              >
                Continuar jogando
              </button>
              <button
                className="btn-modal sair"
                onClick={() => { setConfirmarSaida(false); reiniciarJogo(); }}
              >
                Sim, voltar ao menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
