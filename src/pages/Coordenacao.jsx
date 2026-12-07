import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import api from '../services/api';
import brasaoApm from '../assets/brasao-apm.png';
import bgCadetes from '../assets/bg-login-cadetes.jpg';

const PAPEIS_COORDENACAO = ['ADMIN', 'GESTOR', 'COORDENADOR'];

const cores = {
  bgDark: '#0a1e38',
  painel: '#0f2337',
  painelAlt: '#13294a',
  borda: '#1d3a5f',
  ouro: '#d4af37',
  ouroEscuro: '#b8941f',
  vermelho: '#8b1a2b',
  vermelhoClaro: '#ff6b6b',
  verde: '#2f9e57',
  verdeDestaque: '#1a5932',
  azulInfo: '#2f6fa8',
  textoMuted: '#9fb8d9',
  texto: '#ffffff',
  textoEscuro: '#111111'
};

const LINHAS_QTS_OFICIAL = [
  { tipo: 'rotina', horario: '05h30', titulo: 'ALVORADA', faixaCinza: false },
  { tipo: 'rotina', horario: '06h às 07h05', titulo: 'CAFÉ', faixaCinza: false },
  { tipo: 'rotina', horario: '06h30 às 07h', titulo: 'PASSAGEM DE SERVIÇO', faixaCinza: false },
  { tipo: 'rotina', horario: '07h10 às 07h20', titulo: 'FORMATURA MATUTINA', faixaCinza: false },
  { tipo: 'rotina', horario: '07h20 às 07h30', titulo: 'DESLOCAMENTO E PREPARAÇÃO PARA INÍCIO DAS AULAS', faixaCinza: true },

  { tipo: 'aula', horarioPadrao: '07:30 às 08:20', rotuloHorario: '07h30 às 08h20' },
  { tipo: 'aula', horarioPadrao: '08:20 às 09:10', rotuloHorario: '08h20 às 09h10' },
  { tipo: 'aula', horarioPadrao: '09:10 às 10:00', rotuloHorario: '09h10 às 10h00' },

  { tipo: 'rotina', horario: '10h às 10h20', titulo: 'INTERVALO', faixaCinza: true },

  { tipo: 'aula', horarioPadrao: '10:20 às 11:10', rotuloHorario: '10h20 às 11h10' },
  { tipo: 'aula', horarioPadrao: '11:10 às 12:00', rotuloHorario: '11h10 às 12h' },

  { tipo: 'rotina', horario: '12h às 13h30', titulo: 'ALMOÇO', faixaCinza: true },
  { tipo: 'rotina', horario: '13h30 às 13h40', titulo: 'FORMATURA VESPERTINA', faixaCinza: true },

  { tipo: 'aula', horarioPadrao: '13:40 às 14:30', rotuloHorario: '13h40 às 14h30' },
  { tipo: 'aula', horarioPadrao: '14:30 às 15:20', rotuloHorario: '14h30 às 15h20' },
  { tipo: 'aula', horarioPadrao: '15:20 às 16:10', rotuloHorario: '15h20 às 16h10' },

  { tipo: 'rotina', horario: '16h10 às 16h30', titulo: 'INTERVALO', faixaCinza: true },

  { tipo: 'aula', horarioPadrao: '16:30 às 17:20', rotuloHorario: '16h30 às 17h20' },
  { tipo: 'aula', horarioPadrao: '17:20 às 18:10', rotuloHorario: '17h20 às 18h10' },

  { tipo: 'rotina', horario: '18h10 às 18h20', titulo: 'LEITURA DO BIO', faixaCinza: true },
  { tipo: 'rotina', horario: '18h30 às 19h30', titulo: 'JANTAR', faixaCinza: true }
];

const DIAS_SEMANA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const SUFIXO_ORDINAL_DIA = {
  Segunda: '2ª FEIRA',
  Terça: '3ª FEIRA',
  Quarta: '4ª FEIRA',
  Quinta: '5ª FEIRA',
  Sexta: '6ª FEIRA',
  Sábado: 'SÁBADO'
};

function criarDataLocal(dataStr) {
  if (!dataStr) return null;
  if (dataStr instanceof Date) {
    return new Date(dataStr.getFullYear(), dataStr.getMonth(), dataStr.getDate());
  }
  let ano, mes, dia;
  if (Array.isArray(dataStr)) {
    [ano, mes, dia] = dataStr.map(Number);
  } else {
    const limpa = String(dataStr).split('T')[0];
    const partes = limpa.split('-').map(Number);
    if (partes.length < 3) return null;
    [ano, mes, dia] = partes;
  }
  return new Date(ano, mes - 1, dia);
}

function formatarDataISO(dataObj) {
  const ano = dataObj.getFullYear();
  const mes = String(dataObj.getMonth() + 1).padStart(2, '0');
  const dia = String(dataObj.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function formatarDataBR(dataEntrada) {
  const d = criarDataLocal(dataEntrada);
  if (!d) return '';
  return d.toLocaleDateString('pt-BR');
}

function formatarDiaMesOficial(dataEntrada) {
  const d = criarDataLocal(dataEntrada);
  if (!d) return '';
  const dia = String(d.getDate()).padStart(2, '0');
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}`;
}

function formatarDataPorExtensoSalvador(dataObj = new Date()) {
  const dia = String(dataObj.getDate()).padStart(2, '0');
  const mesExtenso = dataObj.toLocaleDateString('pt-BR', { month: 'long' });
  const mesCapitalizado = mesExtenso.charAt(0).toUpperCase() + mesExtenso.slice(1);
  const ano = dataObj.getFullYear();
  return `Salvador, ${dia} de ${mesCapitalizado} de ${ano}`;
}

function obterLimitesSemana(dataRefStr) {
  const base = criarDataLocal(dataRefStr) || new Date();
  const diaSemana = base.getDay();
  const diffParaSegunda = diaSemana === 0 ? -6 : 1 - diaSemana;
  const segunda = new Date(base.getFullYear(), base.getMonth(), base.getDate() + diffParaSegunda);
  const sabado = new Date(segunda.getFullYear(), segunda.getMonth(), segunda.getDate() + 5);
  return { segunda, sabado };
}

function calcularDataParaDiaDaSemana(dataReferenciaStr, diaDesejado) {
  const indiceDesejado = DIAS_SEMANA.indexOf(diaDesejado);
  if (indiceDesejado === -1) return '';
  const { segunda } = obterLimitesSemana(dataReferenciaStr);
  const dataAlvo = new Date(segunda.getFullYear(), segunda.getMonth(), segunda.getDate() + indiceDesejado);
  return formatarDataISO(dataAlvo);
}

function aulaPertenceASemana(aulaDataStr, dataReferenciaStr) {
  const aulaData = criarDataLocal(aulaDataStr);
  if (!aulaData) return false;
  const { segunda, sabado } = obterLimitesSemana(dataReferenciaStr);
  const inicioMs = new Date(segunda.getFullYear(), segunda.getMonth(), segunda.getDate(), 0, 0, 0, 0).getTime();
  const fimMs = new Date(sabado.getFullYear(), sabado.getMonth(), sabado.getDate(), 23, 59, 59, 999).getTime();
  const aulaMs = aulaData.getTime();
  return aulaMs >= inicioMs && aulaMs <= fimMs;
}

function obterSegundaFeiraInicial() {
  const hoje = new Date();
  if (hoje.getDay() === 0) {
    return formatarDataISO(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 1));
  }
  const { segunda } = obterLimitesSemana(formatarDataISO(hoje));
  return formatarDataISO(segunda);
}

const CHAVE_CONTAGEM_SEMANAS_QTS = 'qts_semanas_fechadas_semestre_v2';
const CHAVE_ESTADO_FECHADO_QTS = 'qts_estado_semanas_fechadas_v1';

function lerEstadoSemanasFechadas() {
  try {
    const raw = localStorage.getItem(CHAVE_ESTADO_FECHADO_QTS);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function definirSemanaFechadaLocal(pelotaoId, segundaObj, sabadoObj, fechada) {
  try {
    const atual = lerEstadoSemanasFechadas();
    const chave = `${pelotaoId || 'geral'}_${formatarDataISO(segundaObj)}_${formatarDataISO(sabadoObj)}`;
    if (fechada) {
      atual[chave] = true;
    } else {
      delete atual[chave];
    }
    localStorage.setItem(CHAVE_ESTADO_FECHADO_QTS, JSON.stringify(atual));
  } catch {
    // ignora falha de armazenamento
  }
}

function isSemanaMarcadaFechadaLocal(pelotaoId, segundaObj, sabadoObj) {
  const atual = lerEstadoSemanasFechadas();
  const chave = `${pelotaoId || 'geral'}_${formatarDataISO(segundaObj)}_${formatarDataISO(sabadoObj)}`;
  return Boolean(atual[chave]);
}

function lerRegistroSemanasSemestre() {
  try {
    const raw = localStorage.getItem(CHAVE_CONTAGEM_SEMANAS_QTS);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function salvarRegistroSemanasSemestre(registro) {
  try {
    localStorage.setItem(CHAVE_CONTAGEM_SEMANAS_QTS, JSON.stringify(registro));
  } catch {
    // ignora falha de armazenamento
  }
}

function resolverSemestreReferencia(semestres, segundaObj) {
  if (!Array.isArray(semestres) || semestres.length === 0) {
    const ano = segundaObj.getFullYear();
    const periodo = segundaObj.getMonth() < 6 ? '1' : '2';
    return { chave: `${ano}.${periodo}`, dataInicio: null };
  }

  const ativo = semestres.find(s => s.ativo === true);
  if (ativo) {
    return {
      chave: String(ativo.id ?? ativo.nome ?? 'ativo'),
      dataInicio: criarDataLocal(ativo.dataInicio)
    };
  }

  const ordenado = [...semestres].sort((a, b) => {
    const dA = criarDataLocal(a.dataInicio)?.getTime() || 0;
    const dB = criarDataLocal(b.dataInicio)?.getTime() || 0;
    return dB - dA;
  });

  const maisRecente = ordenado[0];
  return {
    chave: String(maisRecente.id ?? maisRecente.nome ?? 'semestre'),
    dataInicio: criarDataLocal(maisRecente.dataInicio)
  };
}

function construirChaveEscopoContagem(pelotaoId, semestreRef) {
  const pelotaoParte = pelotaoId ? `pelotao_${pelotaoId}` : 'geral';
  const semestreParte = `sem_${semestreRef.chave}`;
  return `${pelotaoParte}__${semestreParte}`;
}

function registrarFechamentoSemanaNoSemestre(pelotaoId, segundaObj, sabadoObj, semestreRef) {
  const chaveEscopo = construirChaveEscopoContagem(pelotaoId, semestreRef);
  const chaveSemana = `${formatarDataISO(segundaObj)}_${formatarDataISO(sabadoObj)}`;

  const registro = lerRegistroSemanasSemestre();
  const listaAtual = Array.isArray(registro[chaveEscopo]) ? registro[chaveEscopo] : [];

  if (!listaAtual.includes(chaveSemana)) {
    listaAtual.push(chaveSemana);
    listaAtual.sort();
    registro[chaveEscopo] = listaAtual;
    salvarRegistroSemanasSemestre(registro);
  }

  const indiceSemana = listaAtual.indexOf(chaveSemana);
  return {
    numeroSemana: indiceSemana >= 0 ? indiceSemana + 1 : listaAtual.length,
    totalFechadas: listaAtual.length,
    chaveSemana
  };
}

function obterNumeroSemanaSemestre(pelotaoId, segundaObj, sabadoObj, semestreRef, jaFechadaNoBackend) {
  const chaveEscopo = construirChaveEscopoContagem(pelotaoId, semestreRef);
  const chaveSemana = `${formatarDataISO(segundaObj)}_${formatarDataISO(sabadoObj)}`;
  const registro = lerRegistroSemanasSemestre();
  const listaAtual = Array.isArray(registro[chaveEscopo]) ? registro[chaveEscopo] : [];

  const indiceExistente = listaAtual.indexOf(chaveSemana);
  if (indiceExistente >= 0) {
    return indiceExistente + 1;
  }

  if (jaFechadaNoBackend) {
    return listaAtual.length + 1;
  }

  return listaAtual.length > 0 ? listaAtual.length : 1;
}

function extrairPelotaoIdsDaMateria(materia) {
  if (!materia || typeof materia !== 'object') return [];
  const ids = [];

  if (materia.pelotaoId != null) ids.push(String(materia.pelotaoId));
  if (materia.pelotao?.id != null) ids.push(String(materia.pelotao.id));

  if (Array.isArray(materia.pelotoes)) {
    materia.pelotoes.forEach(p => {
      if (p && typeof p === 'object' && p.id != null) ids.push(String(p.id));
      else if (p != null) ids.push(String(p));
    });
  } else if (materia.pelotoes && typeof materia.pelotoes === 'object' && materia.pelotoes.id != null) {
    ids.push(String(materia.pelotoes.id));
  }

  if (Array.isArray(materia.pelotaoIds)) {
    materia.pelotaoIds.forEach(id => {
      if (id != null) ids.push(String(id));
    });
  }

  if (Array.isArray(materia.atribuicoesPelotao)) {
    materia.atribuicoesPelotao.forEach(a => {
      if (a?.pelotaoId != null) ids.push(String(a.pelotaoId));
    });
  }

  return Array.from(new Set(ids));
}

function normalizarDiaSemana(valor) {
  if (!valor) return '';
  const s = String(valor)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (s.includes('seg')) return 'segunda';
  if (s.includes('ter')) return 'terca';
  if (s.includes('qua')) return 'quarta';
  if (s.includes('qui')) return 'quinta';
  if (s.includes('sex')) return 'sexta';
  if (s.includes('sab')) return 'sabado';
  if (s.includes('dom')) return 'domingo';
  return s.trim();
}

export default function Coordenacao() {
  const navigate = useNavigate();
  const location = useLocation();
  const folhaQtsRef = useRef(null);

  const [usuario, setUsuario] = useState(null);
  const [aulasAbertas, setAulasAbertas] = useState([]);
  const [aulasDoQTS, setAulasDoQTS] = useState([]);
  const [listaMaterias, setListaMaterias] = useState([]);
  const [listaInstrutores, setListaInstrutores] = useState([]);
  const [listaSemestres, setListaSemestres] = useState([]);
  const [turmas, setTurmas] = useState([]);
  const [listaPelotoesGlobais, setListaPelotoesGlobais] = useState([]);
  const [vinculosInstrutor, setVinculosInstrutor] = useState({ turmas: [], pelotoes: [], carregado: false });

  const [filtroTurma, setFiltroTurma] = useState(() => location.state?.turmaId ? String(location.state.turmaId) : '');
  const [filtroPelotao, setFiltroPelotao] = useState(() => location.state?.pelotaoId ? String(location.state.pelotaoId) : '');
  const [carregando, setCarregando] = useState(true);

  const [slotAssumindoChave, setSlotAssumindoChave] = useState(null);
  const [materiaEscolhidaNaGrade, setMateriaEscolhidaNaGrade] = useState('');
  const [assumindoAula, setAssumindoAula] = useState(false);

  const [aulaEmEdicaoChave, setAulaEmEdicaoChave] = useState(null);
  const [formEdicaoAula, setFormEdicaoAula] = useState({
    modo: 'INSTRUTOR',
    instrutorId: '',
    materiaId: '',
    nomeInstrucao: '',
    naoMinistrada: false
  });
  const [salvandoEdicaoAula, setSalvandoEdicaoAula] = useState(false);

  const [dataAbertura, setDataAbertura] = useState(() => obterSegundaFeiraInicial());
  const [pelotaoAbertura, setPelotaoAbertura] = useState(() => location.state?.pelotaoId ? String(location.state.pelotaoId) : '');
  const [celulasMarcadas, setCelulasMarcadas] = useState({});
  const [mensagemCadastroAula, setMensagemCadastroAula] = useState('');
  const [publicandoSlots, setPublicandoSlots] = useState(false);
  const [alterandoStatusQts, setAlterandoStatusQts] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [semanaContadaAoFechar, setSemanaContadaAoFechar] = useState(null);
  const [versaoEstadoFechado, setVersaoEstadoFechado] = useState(0);

  const [calendarioAberto, setCalendarioAberto] = useState(false);
  const [mesCalendario, setMesCalendario] = useState(() => {
    const base = criarDataLocal(obterSegundaFeiraInicial()) || new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const papelDoUsuario = String(usuario?.papel || usuario?.role || '').trim().toUpperCase();
  const isAdmin = Boolean(usuario && PAPEIS_COORDENACAO.includes(papelDoUsuario));

  const getDiaDaSemana = (dataStr) => {
    const dataObj = criarDataLocal(dataStr);
    if (!dataObj) return '';
    const dias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    return dias[dataObj.getDay()];
  };

  const tempoParaMinutos = (horaStr) => {
    if (!horaStr) return 0;
    const [h, m] = horaStr.substring(0, 5).split(':').map(Number);
    return h * 60 + m;
  };

  const formatarDataParaJava = (dataStr) => {
    if (!dataStr) return '';
    if (dataStr.includes('/')) {
      const [dia, mes, ano] = dataStr.split('/');
      return `${ano}-${mes}-${dia}`;
    }
    return dataStr;
  };

  const limparSelecoesTemporarias = () => {
    setCelulasMarcadas({});
    setSlotAssumindoChave(null);
    setAulaEmEdicaoChave(null);
    setMensagemCadastroAula('');
    setSemanaContadaAoFechar(null);
  };

  const mudarSemana = (deslocamentoSemanas) => {
    const { segunda } = obterLimitesSemana(dataAbertura);
    const novaSegunda = new Date(
      segunda.getFullYear(),
      segunda.getMonth(),
      segunda.getDate() + deslocamentoSemanas * 7
    );
    setDataAbertura(formatarDataISO(novaSegunda));
    limparSelecoesTemporarias();
  };

  const irParaSemanaAtual = () => {
    setDataAbertura(obterSegundaFeiraInicial());
    limparSelecoesTemporarias();
  };

  const handleSelecionarDataCalendario = (novaData) => {
    if (!novaData) return;
    const { segunda } = obterLimitesSemana(novaData);
    setDataAbertura(formatarDataISO(segunda));
    limparSelecoesTemporarias();
  };

  const abrirCalendario = () => {
    const base = criarDataLocal(dataAbertura) || new Date();
    setMesCalendario(new Date(base.getFullYear(), base.getMonth(), 1));
    setCalendarioAberto(prev => !prev);
  };

  const selecionarDiaNoCalendario = (dataIso) => {
    handleSelecionarDataCalendario(dataIso);
    setCalendarioAberto(false);
  };

  const carregarDados = useCallback(async (dadosUser) => {
    const papel = String(dadosUser?.papel || dadosUser?.role || '').trim().toUpperCase();
    const gestao = PAPEIS_COORDENACAO.includes(papel);
    try {
      const requests = [
        api.get('/grade-aulas?status=ABERTA').catch(() => ({ data: [] })),
        api.get('/materias').catch(() => ({ data: [] })),
        gestao
          ? api.get('/grade-aulas').catch(() => ({ data: [] }))
          : api.get(`/grade-aulas/minhas-aulas/${dadosUser.id}`).catch(() => ({ data: [] })),
        api.get('/semestres').catch(() => ({ data: [] }))
      ];

      if (gestao) {
        requests.push(api.get('/turmas').catch(() => ({ data: [] })));
        requests.push(api.get('/pelotoes').catch(() => ({ data: [] })));
        requests.push(api.get('/instrutores').catch(() => ({ data: [] })));
        requests.push(Promise.resolve({ data: { turmas: [], pelotoes: [] }, carregado: false }));
      } else {
        requests.push(Promise.resolve({ data: [] }));
        requests.push(Promise.resolve({ data: [] }));
        requests.push(Promise.resolve({ data: [] }));
        requests.push(
          api.get(`/instrutores/${dadosUser.id}/vinculos`)
            .then(res => ({ data: res.data, carregado: true }))
            .catch(() => ({ data: { turmas: [], pelotoes: [] }, carregado: false }))
        );
      }

      const [resAbertas, resMaterias, resQts, resSemestres, resTurmas, resPelotoes, resInstrutores, resVinculos] = await Promise.all(requests);
      setAulasAbertas(Array.isArray(resAbertas.data) ? resAbertas.data : []);
      setListaMaterias(Array.isArray(resMaterias.data) ? resMaterias.data : []);
      setAulasDoQTS(Array.isArray(resQts.data) ? resQts.data : []);
      setListaSemestres(Array.isArray(resSemestres.data) ? resSemestres.data : []);
      setTurmas(gestao && Array.isArray(resTurmas.data) ? resTurmas.data : []);
      setListaPelotoesGlobais(gestao && Array.isArray(resPelotoes.data) ? resPelotoes.data : []);
      setListaInstrutores(gestao && Array.isArray(resInstrutores.data) ? resInstrutores.data : []);

      const vinculosCarregados = Boolean(resVinculos?.carregado);
      const turmasVinculadas = vinculosCarregados
        ? (Array.isArray(resVinculos.data?.turmas) ? resVinculos.data.turmas : [])
        : [
            ...(Array.isArray(dadosUser?.turmas) ? dadosUser.turmas : []),
            ...(dadosUser?.turma ? [dadosUser.turma] : [])
          ].filter(Boolean);

      const pelotoesVinculados = vinculosCarregados
        ? (Array.isArray(resVinculos.data?.pelotoes) ? resVinculos.data.pelotoes : [])
        : [
            ...(Array.isArray(dadosUser?.pelotoes) ? dadosUser.pelotoes : []),
            ...(dadosUser?.pelotao ? [dadosUser.pelotao] : [])
          ].filter(Boolean);

      setVinculosInstrutor({
        turmas: turmasVinculadas,
        pelotoes: pelotoesVinculados,
        carregado: vinculosCarregados
      });

      if (!gestao) {
        const mapaTurmasUnicas = new Map();
        turmasVinculadas.forEach(t => {
          if (t?.id != null) mapaTurmasUnicas.set(String(t.id), t);
        });
        pelotoesVinculados.forEach(p => {
          if (p?.turma?.id != null) mapaTurmasUnicas.set(String(p.turma.id), p.turma);
        });

        const listaTurmasUnicas = Array.from(mapaTurmasUnicas.values());
        if (listaTurmasUnicas.length === 1) {
          const unicaTurmaId = String(listaTurmasUnicas[0].id);
          setFiltroTurma(prev => prev || unicaTurmaId);

          const pelotoesDessaTurma = pelotoesVinculados.filter(p => {
            const tId = p?.turmaId ?? p?.turma?.id;
            return tId == null || String(tId) === unicaTurmaId;
          });
          if (pelotoesDessaTurma.length === 1 && pelotoesDessaTurma[0]?.id != null) {
            setFiltroPelotao(prev => prev || String(pelotoesDessaTurma[0].id));
          }
        }
      }
    } catch (err) {
      console.error('Erro ao carregar dados da Coordenação:', err);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      navigate('/login');
      return;
    }

    api.get('/login/me')
      .then(res => {
        const dadosUser = res.data;
        if (dadosUser.primeiroAcesso === true || String(dadosUser.primeiroAcesso) === 'true') {
          navigate('/primeiro-acesso');
          return;
        }
        setUsuario(dadosUser);
        carregarDados(dadosUser);
      })
      .catch(() => {
        const papelSalvo = localStorage.getItem('papel_usuario');
        if (papelSalvo) {
          const usuarioFallback = { papel: papelSalvo };
          setUsuario(usuarioFallback);
          carregarDados(usuarioFallback);
        } else {
          navigate('/login');
        }
      });
  }, [navigate, carregarDados]);

  const getMateriasDoInstrutor = useCallback((instrutorId, opcoes = {}) => {
    if (!instrutorId) return [];
    const { pelotaoId, exigirPelotao = false } = opcoes;
    const instIdStr = String(instrutorId);

    if (!pelotaoId) {
      if (exigirPelotao) return [];
      return listaMaterias.filter(m => {
        if (Array.isArray(m.atribuicoesPelotao) && m.atribuicoesPelotao.length > 0) {
          return m.atribuicoesPelotao.some(a => String(a.instrutorId) === instIdStr);
        }
        return (
          String(m.instrutorId) === instIdStr ||
          (m.instrutor && String(m.instrutor.id) === instIdStr)
        );
      });
    }

    const pIdStr = String(pelotaoId);

    return listaMaterias.filter(m => {
      const temAtribuicoesNoPelotao =
        Array.isArray(m.atribuicoesPelotao) &&
        m.atribuicoesPelotao.some(a => String(a.pelotaoId) === pIdStr);

      if (temAtribuicoesNoPelotao) {
        return m.atribuicoesPelotao.some(
          a => String(a.pelotaoId) === pIdStr && String(a.instrutorId) === instIdStr
        );
      }

      if (Array.isArray(m.atribuicoesPelotao) && m.atribuicoesPelotao.length > 0 && exigirPelotao) {
        return false;
      }

      const pertenceAoInstrutor =
        String(m.instrutorId) === instIdStr ||
        (m.instrutor && String(m.instrutor.id) === instIdStr);

      if (!pertenceAoInstrutor) return false;
      return extrairPelotaoIdsDaMateria(m).includes(pIdStr);
    });
  }, [listaMaterias]);

  const turmasDisponiveisParaSelecao = (() => {
    if (isAdmin) return turmas;
    const mapa = new Map();
    (vinculosInstrutor.turmas || []).forEach(t => {
      if (t?.id != null) mapa.set(String(t.id), t);
    });
    (vinculosInstrutor.pelotoes || []).forEach(p => {
      const t = p?.turma;
      if (t?.id != null && !mapa.has(String(t.id))) {
        mapa.set(String(t.id), t);
      }
    });
    return Array.from(mapa.values());
  })();

  const pelotoesVinculadosInstrutorLista = (() => {
    const origem = vinculosInstrutor.carregado
      ? (Array.isArray(vinculosInstrutor.pelotoes) ? vinculosInstrutor.pelotoes : [])
      : [
          ...(Array.isArray(usuario?.pelotoes) ? usuario.pelotoes : []),
          ...(usuario?.pelotao ? [usuario.pelotao] : [])
        ];

    const mapaUnicos = new Map();
    origem.forEach(p => {
      if (p && p.id != null) {
        mapaUnicos.set(String(p.id), p);
      }
    });
    return Array.from(mapaUnicos.values());
  })();

  const pelotoesDaTurmaFiltrada = (() => {
    if (!filtroTurma) return [];

    if (isAdmin) {
      const turmaAdmin = turmas.find(t => String(t.id) === String(filtroTurma));
      if (Array.isArray(turmaAdmin?.pelotoes) && turmaAdmin.pelotoes.length > 0) {
        return turmaAdmin.pelotoes;
      }
      return listaPelotoesGlobais.filter(
        p => String(p.turmaId ?? p.turma?.id) === String(filtroTurma)
      );
    }

    return pelotoesVinculadosInstrutorLista.filter(p => {
      const turmaDoPelotaoId = p.turmaId ?? p.turma?.id;
      return turmaDoPelotaoId == null || String(turmaDoPelotaoId) === String(filtroTurma);
    });
  })();

  const idsPelotoesDoInstrutor = new Set(
    pelotoesVinculadosInstrutorLista.map(p => String(p.id))
  );

  const totalCelulasMarcadas = Object.keys(celulasMarcadas).length;
  const { segunda: segundaSemana, sabado: sabadoSemana } = obterLimitesSemana(dataAbertura);

  const emModoAberturaComPelotao = Boolean(isAdmin && pelotaoAbertura);
  const podeExibirTabelaQTS = isAdmin
    ? (emModoAberturaComPelotao || (Boolean(filtroTurma) && Boolean(filtroPelotao)))
    : (Boolean(filtroTurma) && Boolean(filtroPelotao));

  const pelotaoAtivoFiltro = isAdmin
    ? (emModoAberturaComPelotao ? pelotaoAbertura : filtroPelotao)
    : filtroPelotao;

  const instrutorPertenceAoPelotao = Boolean(
    pelotaoAtivoFiltro && idsPelotoesDoInstrutor.has(String(pelotaoAtivoFiltro))
  );

  const minhasMaterias = !pelotaoAtivoFiltro
    ? []
    : getMateriasDoInstrutor(usuario?.id, {
        pelotaoId: pelotaoAtivoFiltro,
        exigirPelotao: true
      });

  useEffect(() => {
    if (usuario?.id) {
      if (!pelotaoAtivoFiltro || minhasMaterias.length === 0) {
        setMateriaEscolhidaNaGrade('');
      } else if (minhasMaterias.length === 1) {
        setMateriaEscolhidaNaGrade(String(minhasMaterias[0].id));
      } else {
        const aindaValida = minhasMaterias.some(m => String(m.id) === String(materiaEscolhidaNaGrade));
        if (!aindaValida) setMateriaEscolhidaNaGrade('');
      }
    }
  }, [usuario?.id, pelotaoAtivoFiltro, filtroTurma, minhasMaterias, materiaEscolhidaNaGrade]);

  const handleTrocarTurmaFiltro = (novaTurmaId) => {
    setFiltroTurma(novaTurmaId);
    if (!isAdmin && novaTurmaId) {
      const pelotoesDaNovaTurma = pelotoesVinculadosInstrutorLista.filter(p => {
        const tId = p.turmaId ?? p.turma?.id;
        return tId == null || String(tId) === String(novaTurmaId);
      });
      setFiltroPelotao(pelotoesDaNovaTurma.length === 1 ? String(pelotoesDaNovaTurma[0].id) : '');
    } else {
      setFiltroPelotao('');
    }
    if (isAdmin) setPelotaoAbertura('');
    setSlotAssumindoChave(null);
    setAulaEmEdicaoChave(null);
    setMateriaEscolhidaNaGrade('');
    setSemanaContadaAoFechar(null);
    setMensagemCadastroAula('');
  };

  const semestreRef = resolverSemestreReferencia(listaSemestres, segundaSemana);

  const turmaSelecionadaObj = turmasDisponiveisParaSelecao.find(
    t => String(t.id) === String(filtroTurma)
  );
  const pelotaoSelecionadoObj =
    pelotoesDaTurmaFiltrada.find(p => String(p.id) === String(pelotaoAtivoFiltro)) ||
    (isAdmin ? listaPelotoesGlobais.find(p => String(p.id) === String(pelotaoAtivoFiltro)) : null);

  const nomeTurmaCabecalho = turmaSelecionadaObj?.nome
    ? `TURMA ${turmaSelecionadaObj.nome.toUpperCase()}`
    : 'TURMA';
  const nomePelotaoCabecalho = pelotaoSelecionadoObj?.nome
    ? `PELOTÃO "${pelotaoSelecionadoObj.nome.toUpperCase()}"`
    : '';

  const nomeCoordenadorAssinatura = (
    usuario?.postoGraduacao
      ? `${usuario?.nome || usuario?.nomeGuerra || ''} – ${usuario.postoGraduacao}`
      : (usuario?.nome || usuario?.nomeGuerra || 'COORDENADOR(A) DE ENSINO')
  ).toUpperCase();

  const cargoCoordenadorAssinatura = turmaSelecionadaObj?.nome
    ? `Coordenador(a) de Ensino do ${turmaSelecionadaObj.nome}`
    : 'Coordenador(a) de Ensino';

  const aulasCombinadas = (() => {
    const mapaPorId = new Map();
    aulasDoQTS.forEach(a => {
      if (a?.id != null) mapaPorId.set(String(a.id), a);
    });
    aulasAbertas.forEach(a => {
      if (a?.id != null && !mapaPorId.has(String(a.id))) {
        mapaPorId.set(String(a.id), a);
      }
    });
    return Array.from(mapaPorId.values());
  })();

  const normalizarNomeMateria = useCallback((valor) => {
    if (!valor) return '';
    return String(valor)
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }, []);

  const resolverNomeMateriaPorId = useCallback((materiaId) => {
    if (materiaId == null || materiaId === '') return '';
    const encontrada = listaMaterias.find(m => String(m.id) === String(materiaId));
    return encontrada?.nome || '';
  }, [listaMaterias]);

  const haChoqueHorarioEmOutroPelotao = useCallback((
    instrutorId,
    dataStr,
    diaStr,
    horarioInicioStr,
    horarioFimStr,
    pelotaoAlvoId,
    ignorarAulaId = null,
    materiaIdAlvo = null
  ) => {
    if (!instrutorId || !pelotaoAlvoId) return null;

    const instIdStr = String(instrutorId);
    const pelotaoAlvoStr = String(pelotaoAlvoId);
    const iniAlvo = tempoParaMinutos(horarioInicioStr);
    const fimAlvo = tempoParaMinutos(horarioFimStr);
    const dataAlvoObj = criarDataLocal(dataStr);
    const dataAlvoIso = dataAlvoObj ? formatarDataISO(dataAlvoObj) : '';
    const diaAlvoNorm = normalizarDiaSemana(
      diaStr || (dataAlvoIso ? getDiaDaSemana(dataAlvoIso) : '')
    );

    const aulaConflitante = aulasCombinadas.find(aula => {
      if (!aula || String(aula.status || '').toUpperCase() === 'FECHADA') return false;
      if (ignorarAulaId != null && String(aula.id) === String(ignorarAulaId)) return false;

      const aulaInstId = aula.instrutorId ?? aula.instrutor?.id ?? aula.instrutor?.usuarioId;
      if (aulaInstId == null || String(aulaInstId) !== instIdStr) return false;

      const aulaPelotaoId = aula.pelotaoId ?? aula.pelotao?.id;
      if (aulaPelotaoId == null || String(aulaPelotaoId) === pelotaoAlvoStr) return false;

      const aulaDataObj = criarDataLocal(aula.data);
      const aulaDataIso = aulaDataObj ? formatarDataISO(aulaDataObj) : '';
      const diaAulaNorm = normalizarDiaSemana(
        aula.diaDaSemana || (aulaDataIso ? getDiaDaSemana(aulaDataIso) : '')
      );

      const mesmoDia = (dataAlvoIso && aulaDataIso)
        ? dataAlvoIso === aulaDataIso
        : (Boolean(diaAlvoNorm) && diaAlvoNorm === diaAulaNorm);

      if (!mesmoDia) return false;

      const iniExist = tempoParaMinutos(aula.horarioInicio);
      const fimExist = tempoParaMinutos(aula.horarioFim);
      return iniAlvo < fimExist && fimAlvo > iniExist;
    });

    if (!aulaConflitante) return null;

    const nomePelotaoConflito =
      aulaConflitante.pelotaoNome ||
      aulaConflitante.pelotao?.nome ||
      listaPelotoesGlobais.find(
        p => String(p.id) === String(aulaConflitante.pelotaoId ?? aulaConflitante.pelotao?.id)
      )?.nome ||
      'outro pelotão';

    const materiaExistenteId = aulaConflitante.materiaId ?? aulaConflitante.materia?.id;
    const nomeMateriaExistente =
      aulaConflitante.materiaNome ||
      aulaConflitante.materia?.nome ||
      resolverNomeMateriaPorId(materiaExistenteId);

    const nomeMateriaAlvo = resolverNomeMateriaPorId(materiaIdAlvo);

    const mesmaMateria =
      (materiaIdAlvo != null && materiaIdAlvo !== '' && materiaExistenteId != null && String(materiaIdAlvo) === String(materiaExistenteId)) ||
      (
        Boolean(normalizarNomeMateria(nomeMateriaAlvo)) &&
        normalizarNomeMateria(nomeMateriaAlvo) === normalizarNomeMateria(nomeMateriaExistente)
      );

    if (mesmaMateria) {
      return {
        tipo: 'confirmacao',
        mensagem: 'Existe choque de horário! Você já pegou esse horário em outro pelotão para a mesma matéria, Tem certeza que deseja continuar?'
      };
    }

    return {
      tipo: 'bloqueio',
      mensagem: `Choque de horário: este instrutor já possui aula de outra matéria neste horário no ${nomePelotaoConflito}.`
    };
  }, [aulasCombinadas, listaPelotoesGlobais, resolverNomeMateriaPorId, normalizarNomeMateria]);

  const aulasFiltradas = podeExibirTabelaQTS
    ? aulasCombinadas.filter(aula => {
        if (!aula.data) return false;
        if (!aulaPertenceASemana(aula.data, dataAbertura)) return false;
        if (pelotaoAtivoFiltro) {
          return String(aula.pelotaoId || aula.pelotao?.id) === String(pelotaoAtivoFiltro);
        }
        return true;
      })
    : [];

  const haAulaFechadaNaSemana = aulasFiltradas.some(
    a => String(a.status || '').toUpperCase() === 'FECHADA'
  );

  void versaoEstadoFechado;
  const qtsSemanaFechado = podeExibirTabelaQTS
    ? (haAulaFechadaNaSemana || isSemanaMarcadaFechadaLocal(pelotaoAtivoFiltro, segundaSemana, sabadoSemana))
    : false;

  const numeroSemanaExibido = semanaContadaAoFechar
    ?? obterNumeroSemanaSemestre(pelotaoAtivoFiltro, segundaSemana, sabadoSemana, semestreRef, qtsSemanaFechado);

  const abrirEdicaoAulaCoordenador = (chave, aula) => {
    if (!isAdmin || !aula?.id) return;
    const temInstrutor = aula.instrutorId != null || aula.instrutor?.id != null;
    const temInstrucao = Boolean(aula.instrucaoAvulsa && String(aula.instrucaoAvulsa).trim());
    const instrutorAtualId = aula.instrutorId ?? aula.instrutor?.id ?? '';
    const materiaAtualId = aula.materiaId ?? aula.materia?.id ?? '';

    setAulaEmEdicaoChave(chave);
    setFormEdicaoAula({
      modo: temInstrucao && !temInstrutor ? 'INSTRUCAO' : 'INSTRUTOR',
      instrutorId: instrutorAtualId ? String(instrutorAtualId) : '',
      materiaId: materiaAtualId ? String(materiaAtualId) : '',
      nomeInstrucao: temInstrucao ? String(aula.instrucaoAvulsa).trim() : '',
      naoMinistrada: Boolean(aula.naoMinistrada)
    });
    setMensagemCadastroAula('');
  };

  const handleSalvarEdicaoAulaCoordenador = async (aula) => {
    if (!isAdmin || !aula?.id) return;

    if (formEdicaoAula.modo === 'INSTRUTOR') {
      if (!formEdicaoAula.instrutorId || !formEdicaoAula.materiaId) {
        setMensagemCadastroAula('Erro: Selecione o Instrutor e a Matéria para substituir no QTS.');
        return;
      }
    }

    const dataFormatada = formatarDataParaJava(aula.data);
    const diaCalculado = getDiaDaSemana(dataFormatada) || aula.diaDaSemana;
    const pelotaoAlvoId = aula.pelotaoId ?? aula.pelotao?.id ?? parseInt(pelotaoAtivoFiltro, 10);

    if (formEdicaoAula.modo === 'INSTRUTOR' && formEdicaoAula.instrutorId && formEdicaoAula.materiaId && !formEdicaoAula.naoMinistrada) {
      const choqueEdicao = haChoqueHorarioEmOutroPelotao(
        formEdicaoAula.instrutorId,
        dataFormatada,
        diaCalculado,
        aula.horarioInicio,
        aula.horarioFim,
        pelotaoAlvoId,
        aula.id,
        formEdicaoAula.materiaId
      );
      if (choqueEdicao?.tipo === 'bloqueio') {
        setMensagemCadastroAula(`Erro: ${choqueEdicao.mensagem}`);
        return;
      }
      if (choqueEdicao?.tipo === 'confirmacao' && !window.confirm(choqueEdicao.mensagem)) {
        return;
      }
    }

    setSalvandoEdicaoAula(true);
    setMensagemCadastroAula('Salvando alteração do QTS...');

    try {
      const diaFormatado = String(diaCalculado || '').toUpperCase() === 'SÁBADO'
        ? 'SÁBADO'
        : `${String(diaCalculado || '').toUpperCase()}-FEIRA`;

      const atribuiuInstrutor = formEdicaoAula.modo === 'INSTRUTOR' && formEdicaoAula.instrutorId && formEdicaoAula.materiaId;
      const nomeInstrucao = (formEdicaoAula.nomeInstrucao || '').trim();
      const naoMinistradaFlag = Boolean(formEdicaoAula.naoMinistrada);

      const payload = atribuiuInstrutor
        ? {
            id: aula.id,
            data: dataFormatada,
            diaDaSemana: diaFormatado,
            horarioInicio: aula.horarioInicio,
            horarioFim: aula.horarioFim,
            pelotaoId: pelotaoAlvoId,
            instrutorId: parseInt(formEdicaoAula.instrutorId, 10),
            materiaId: parseInt(formEdicaoAula.materiaId, 10),
            status: 'PREENCHIDA',
            instrucaoAvulsa: null,
            naoMinistrada: naoMinistradaFlag
          }
        : {
            id: aula.id,
            data: dataFormatada,
            diaDaSemana: diaFormatado,
            horarioInicio: aula.horarioInicio,
            horarioFim: aula.horarioFim,
            pelotaoId: pelotaoAlvoId,
            instrutorId: null,
            materiaId: null,
            status: qtsSemanaFechado ? 'FECHADA' : 'ABERTA',
            instrucaoAvulsa: nomeInstrucao || null,
            naoMinistrada: naoMinistradaFlag
          };

      await api.put(`/grade-aulas/${aula.id}`, payload);
      setAulaEmEdicaoChave(null);
      setMensagemCadastroAula(
        naoMinistradaFlag
          ? 'Aula marcada como não ministrada e carga horária descontabilizada!'
          : 'Horário do QTS alterado com sucesso!'
      );
      if (usuario) await carregarDados(usuario);
    } catch (error) {
      setMensagemCadastroAula(error.response?.data?.message || 'Erro ao alterar o horário do QTS.');
    } finally {
      setSalvandoEdicaoAula(false);
    }
  };

  const handleFecharOuReabrirQTS = async () => {
    if (!pelotaoAtivoFiltro) {
      setMensagemCadastroAula('Erro: Selecione a Turma e o Pelotão antes de fechar/reabrir o QTS.');
      return;
    }

    const acaoFechar = !qtsSemanaFechado;
    const textoConfirmacao = acaoFechar
      ? 'Deseja FECHAR o QTS desta semana? Nenhum instrutor poderá mais pegar horários livres nesta semana.'
      : 'Deseja REABRIR o QTS desta semana para que os instrutores possam voltar a pegar horários livres?';

    if (!window.confirm(textoConfirmacao)) return;

    setAlterandoStatusQts(true);
    setMensagemCadastroAula('');
    try {
      const endpoint = acaoFechar ? '/grade-aulas/fechar-semana' : '/grade-aulas/reabrir-semana';
      await api.put(endpoint, null, {
        params: {
          pelotaoId: parseInt(pelotaoAtivoFiltro, 10),
          dataInicio: formatarDataISO(segundaSemana),
          dataFim: formatarDataISO(sabadoSemana)
        }
      });

      setCelulasMarcadas({});
      setSlotAssumindoChave(null);
      setAulaEmEdicaoChave(null);

      if (acaoFechar) {
        definirSemanaFechadaLocal(pelotaoAtivoFiltro, segundaSemana, sabadoSemana, true);
        setVersaoEstadoFechado(v => v + 1);
        const contagem = registrarFechamentoSemanaNoSemestre(
          pelotaoAtivoFiltro,
          segundaSemana,
          sabadoSemana,
          semestreRef
        );
        setSemanaContadaAoFechar(contagem.numeroSemana);
        setMensagemCadastroAula(
          `QTS fechado com sucesso! Contagem do semestre atualizada para SEMANA ${contagem.numeroSemana}.`
        );
      } else {
        definirSemanaFechadaLocal(pelotaoAtivoFiltro, segundaSemana, sabadoSemana, false);
        setVersaoEstadoFechado(v => v + 1);
        setSemanaContadaAoFechar(null);
        setMensagemCadastroAula('QTS reaberto com sucesso!');
      }

      if (usuario) await carregarDados(usuario);
    } catch (error) {
      const detalheErro = error.response?.data?.message || 'Não foi possível alterar o status do QTS.';
      setMensagemCadastroAula(`Erro: ${detalheErro}`);
      if (error.response?.status === 422 && usuario) {
        await carregarDados(usuario);
      }
    } finally {
      setAlterandoStatusQts(false);
    }
  };

  const handleConfirmarAssumirNaGrade = async (aula) => {
    if (!instrutorPertenceAoPelotao && minhasMaterias.length === 0) {
      setMensagemCadastroAula('Erro: Você só pode assumir horários em pelotões vinculados ao seu perfil ou matéria.');
      return;
    }
    if (qtsSemanaFechado || String(aula?.status || '').toUpperCase() === 'FECHADA') {
      setMensagemCadastroAula('Erro: Este QTS já foi fechado pelo coordenador e não aceita mais atribuições.');
      return;
    }
    const temInstrucao = Boolean(aula?.instrucaoAvulsa && String(aula.instrucaoAvulsa).trim());
    if (temInstrucao) {
      setMensagemCadastroAula('Erro: Este horário possui uma instrução definitiva definida pela coordenação.');
      return;
    }
    if (!materiaEscolhidaNaGrade) {
      setMensagemCadastroAula('Erro: Selecione qual das suas matérias deste pelotão você vai ministrar.');
      return;
    }
    if (!usuario?.id) {
      setMensagemCadastroAula('Erro: Sessão inválida. Faça login novamente.');
      return;
    }

    const choqueAssumir = haChoqueHorarioEmOutroPelotao(
      usuario.id,
      aula.data,
      getDiaDaSemana(aula.data),
      aula.horarioInicio,
      aula.horarioFim,
      aula.pelotaoId ?? aula.pelotao?.id ?? pelotaoAtivoFiltro,
      aula.id,
      materiaEscolhidaNaGrade
    );

    if (choqueAssumir?.tipo === 'bloqueio') {
      setMensagemCadastroAula(`Erro: ${choqueAssumir.mensagem}`);
      return;
    }

    if (choqueAssumir?.tipo === 'confirmacao') {
      if (!window.confirm(choqueAssumir.mensagem)) return;
    } else if (!window.confirm('Deseja confirmar e assumir este horário na grade?')) {
      return;
    }

    setAssumindoAula(true);
    setMensagemCadastroAula('');
    try {
      await api.put(`/grade-aulas/${aula.id}/assumir/materia/${materiaEscolhidaNaGrade}`);
      setSlotAssumindoChave(null);
      setMateriaEscolhidaNaGrade('');
      setMensagemCadastroAula('Horário assumido na grade.');
      if (usuario) carregarDados(usuario);
    } catch (error) {
      setMensagemCadastroAula(`Erro: ${error.response?.data?.message || 'Falha ao assumir horário.'}`);
      if (usuario) carregarDados(usuario);
    } finally {
      setAssumindoAula(false);
    }
  };

  const toggleCelulaQTS = (horarioPadrao, dia) => {
    if (!isAdmin) return;
    if (qtsSemanaFechado) {
      setMensagemCadastroAula('Erro: Este QTS está fechado. Reabra o QTS se precisar adicionar horários.');
      return;
    }
    setMensagemCadastroAula('');

    const chave = `${horarioPadrao}__${dia}`;
    const dataCalculada = calcularDataParaDiaDaSemana(dataAbertura, dia);

    setCelulasMarcadas(prev => {
      const next = { ...prev };
      if (next[chave]) {
        delete next[chave];
      } else {
        next[chave] = {
          horarioPadrao,
          dia,
          data: dataCalculada,
          modo: 'INSTRUCAO',
          nomeInstrucao: '',
          instrutorId: '',
          materiaId: ''
        };
      }
      return next;
    });
  };

  const atualizarCampoMarcacao = (chave, camposAtualizados) => {
    setCelulasMarcadas(prev => {
      if (!prev[chave]) return prev;
      return {
        ...prev,
        [chave]: {
          ...prev[chave],
          ...camposAtualizados
        }
      };
    });
  };

  const handlePublicarCelulasMarcadas = async (e) => {
    e.preventDefault();
    if (qtsSemanaFechado) {
      setMensagemCadastroAula('Erro: Este QTS está fechado. Reabra o QTS antes de postar novos horários.');
      return;
    }

    const entradas = Object.values(celulasMarcadas);

    if (!pelotaoAbertura) {
      setMensagemCadastroAula('Erro: Selecione o Pelotão Alvo antes de postar.');
      return;
    }
    if (entradas.length === 0) {
      setMensagemCadastroAula('Erro: Clique na grelha QTS nos horários que deseja abrir.');
      return;
    }

    for (const item of entradas) {
      if (item.modo === 'INSTRUTOR') {
        if (!item.instrutorId || !item.materiaId) {
          setMensagemCadastroAula(`Erro: Selecione o Instrutor e a Matéria em ${item.dia} (${item.horarioPadrao}).`);
          return;
        }
        const [inicio, fim] = item.horarioPadrao.split(' às ');
        const dataFinal = item.data || calcularDataParaDiaDaSemana(dataAbertura, item.dia);
        const choqueSlot = haChoqueHorarioEmOutroPelotao(
          item.instrutorId,
          dataFinal,
          item.dia,
          inicio,
          fim,
          pelotaoAbertura,
          null,
          item.materiaId
        );
        if (choqueSlot?.tipo === 'bloqueio') {
          setMensagemCadastroAula(`Erro: ${choqueSlot.mensagem}`);
          return;
        }
        if (choqueSlot?.tipo === 'confirmacao' && !window.confirm(choqueSlot.mensagem)) {
          return;
        }
      }
    }

    setPublicandoSlots(true);
    setMensagemCadastroAula('Postando horários marcados na grelha QTS...');

    try {
      const requisicoes = entradas.map(item => {
        const [inicio, fim] = item.horarioPadrao.split(' às ');
        const dataFinal = item.data || calcularDataParaDiaDaSemana(dataAbertura, item.dia);
        const dataFormatada = formatarDataParaJava(dataFinal);
        const diaCalculado = getDiaDaSemana(dataFormatada) || item.dia;
        const nomeInstrucao = (item.nomeInstrucao || '').trim();
        const diaFormatado = diaCalculado.toUpperCase() === 'SÁBADO'
          ? 'SÁBADO'
          : `${diaCalculado.toUpperCase()}-FEIRA`;

        const atribuiuInstrutor = item.modo === 'INSTRUTOR' && item.instrutorId && item.materiaId;
        const instrutorIdNum = atribuiuInstrutor ? parseInt(item.instrutorId, 10) : null;
        const materiaIdNum = atribuiuInstrutor ? parseInt(item.materiaId, 10) : null;

        const payload = atribuiuInstrutor
          ? {
              data: dataFormatada,
              diaDaSemana: diaFormatado,
              horarioInicio: inicio,
              horarioFim: fim,
              pelotaoId: parseInt(pelotaoAbertura, 10),
              instrutorId: instrutorIdNum,
              materiaId: materiaIdNum,
              status: 'PREENCHIDA',
              instrucaoAvulsa: null,
              naoMinistrada: false
            }
          : {
              data: dataFormatada,
              diaDaSemana: diaFormatado,
              horarioInicio: inicio,
              horarioFim: fim,
              pelotaoId: parseInt(pelotaoAbertura, 10),
              status: 'ABERTA',
              instrucaoAvulsa: nomeInstrucao || null,
              naoMinistrada: false
            };

        return api.post('/grade-aulas', payload);
      });

      await Promise.all(requisicoes);
      setMensagemCadastroAula(`${entradas.length} horário(s) postado(s) na grelha QTS com sucesso!`);
      setCelulasMarcadas({});
      if (usuario) await carregarDados(usuario);
    } catch (error) {
      setMensagemCadastroAula(error.response?.data?.message || 'Erro ao postar um ou mais horários. Verifique os dados.');
    } finally {
      setPublicandoSlots(false);
    }
  };

  const handleGerarPdfQTS = async () => {
    if (!folhaQtsRef.current) return;
    setGerandoPdf(true);
    try {
      const canvas = await html2canvas(folhaQtsRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });

      const margemMm = 5;
      const larguraPagina = pdf.internal.pageSize.getWidth();
      const alturaPagina = pdf.internal.pageSize.getHeight();
      const larguraUtil = larguraPagina - margemMm * 2;
      const alturaUtil = alturaPagina - margemMm * 2;

      const proporcao = Math.min(larguraUtil / canvas.width, alturaUtil / canvas.height);
      const larguraFinal = canvas.width * proporcao;
      const alturaFinal = canvas.height * proporcao;
      const posX = (larguraPagina - larguraFinal) / 2;
      const posY = (alturaPagina - alturaFinal) / 2;

      pdf.addImage(imgData, 'PNG', posX, posY, larguraFinal, alturaFinal);

      const partePelotao = pelotaoSelecionadoObj?.nome
        ? `Pelotao_${pelotaoSelecionadoObj.nome.replace(/\s+/g, '_')}_`
        : '';
      const parteTurma = turmaSelecionadaObj?.nome
        ? `${turmaSelecionadaObj.nome.replace(/\s+/g, '_')}_`
        : '';
      const periodo = `${formatarDiaMesOficial(segundaSemana).replace('/', '-')}_a_${formatarDiaMesOficial(sabadoSemana).replace('/', '-')}`;

      pdf.save(`QTS_${parteTurma}${partePelotao}${periodo}.pdf`);
    } catch (error) {
      console.error('Erro ao gerar PDF do QTS:', error);
      setMensagemCadastroAula('Erro: Não foi possível gerar o PDF da grade QTS.');
    } finally {
      setGerandoPdf(false);
    }
  };

  const renderMiniCalendario = () => {
    if (!calendarioAberto) return null;

    const ano = mesCalendario.getFullYear();
    const mes = mesCalendario.getMonth();
    const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
    const diasNoMes = new Date(ano, mes + 1, 0).getDate();
    const { segunda: segAtual, sabado: sabAtual } = obterLimitesSemana(dataAbertura);
    const hojeIso = formatarDataISO(new Date());

    const celulas = [];
    for (let i = 0; i < primeiroDiaSemana; i++) {
      celulas.push(<div key={`vazio-${i}`} />);
    }

    for (let dia = 1; dia <= diasNoMes; dia++) {
      const dataObj = new Date(ano, mes, dia);
      const iso = formatarDataISO(dataObj);
      const naSemanaSelecionada =
        dataObj.getTime() >= segAtual.getTime() && dataObj.getTime() <= sabAtual.getTime();
      const ehHoje = iso === hojeIso;

      celulas.push(
        <button
          key={iso}
          type="button"
          onClick={() => selecionarDiaNoCalendario(iso)}
          style={{
            height: '30px',
            borderRadius: '5px',
            border: ehHoje ? `1.5px solid ${cores.ouro}` : '1px solid transparent',
            backgroundColor: naSemanaSelecionada ? '#dbeafe' : 'transparent',
            color: naSemanaSelecionada ? '#0f172a' : '#1e293b',
            fontWeight: naSemanaSelecionada || ehHoje ? 'bold' : 'normal',
            fontSize: '12px',
            cursor: 'pointer'
          }}
        >
          {dia}
        </button>
      );
    }

    const nomeMes = mesCalendario.toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric'
    });

    return (
      <div
        style={{
          position: 'absolute',
          top: 'calc(100% + 6px)',
          left: 0,
          zIndex: 30,
          width: '272px',
          backgroundColor: '#ffffff',
          border: '1px solid #475569',
          borderRadius: '8px',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.25)',
          padding: '12px',
          color: '#0f172a'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <button
            type="button"
            onClick={() => setMesCalendario(new Date(ano, mes - 1, 1))}
            style={{ ...navSemanaBtnStyle, padding: '4px 8px' }}
          >
            ‹
          </button>
          <span style={{ fontSize: '13px', fontWeight: 'bold', textTransform: 'capitalize' }}>
            {nomeMes}
          </span>
          <button
            type="button"
            onClick={() => setMesCalendario(new Date(ano, mes + 1, 1))}
            style={{ ...navSemanaBtnStyle, padding: '4px 8px' }}
          >
            ›
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', textAlign: 'center', fontSize: '11px', fontWeight: 'bold', color: '#64748b', marginBottom: '4px' }}>
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, idx) => (
            <span key={`${d}-${idx}`}>{d}</span>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '3px' }}>
          {celulas}
        </div>
      </div>
    );
  };

  const renderNavegadorSemana = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', position: 'relative' }}>
      <span style={{ fontSize: '13px', color: '#334155', fontWeight: 'bold' }}>
        Navegação da Semana
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => {
            setCalendarioAberto(false);
            mudarSemana(-1);
          }}
          title="Voltar 1 semana"
          style={navSemanaBtnStyle}
        >
          ← Anterior
        </button>

        <div style={{
          padding: '8px 12px',
          backgroundColor: '#ffffff',
          border: '1px solid #475569',
          borderRadius: '5px',
          fontWeight: 'bold',
          fontSize: '13px',
          color: cores.bgDark,
          minWidth: '175px',
          textAlign: 'center'
        }}>
          {formatarDataBR(segundaSemana)} a {formatarDataBR(sabadoSemana)}
        </div>

        <button
          type="button"
          onClick={() => {
            setCalendarioAberto(false);
            mudarSemana(1);
          }}
          title="Avançar 1 semana"
          style={navSemanaBtnStyle}
        >
          Próxima →
        </button>

        <button
          type="button"
          onClick={() => {
            setCalendarioAberto(false);
            irParaSemanaAtual();
          }}
          title="Ir para a semana atual"
          style={{
            ...navSemanaBtnStyle,
            backgroundColor: '#e2e8f0',
            borderColor: '#64748b'
          }}
        >
          Hoje
        </button>

        <button
          type="button"
          onClick={abrirCalendario}
          title="Abrir calendário para escolher uma data"
          style={{
            ...navSemanaBtnStyle,
            backgroundColor: calendarioAberto ? '#dbeafe' : '#ffffff',
            borderColor: calendarioAberto ? '#1d4ed8' : '#475569'
          }}
        >
          📅 Escolher data
        </button>
      </div>

      {renderMiniCalendario()}
    </div>
  );

  return (
    <div className="coordenacao-page" style={{ minHeight: '100vh', backgroundColor: cores.bgDark, color: cores.texto, fontFamily: 'sans-serif' }}>
      <style>{`
        .coordenacao-page * { box-sizing: border-box; }
        .coordenacao-main { max-width: 100%; width: 100%; margin: 0 auto; padding: 16px 10px 60px; display: flex; flex-direction: column; gap: 20px; }
        .qts-scroll-wrap { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; border-radius: 6px; }
        .qts-folha-oficial { background-color: #ffffff; color: #000000; border: 1px solid #000000; padding: 12px; min-width: 780px; width: 100%; }
        .qts-topo-oficial { display: grid; grid-template-columns: 185px 1fr 185px; align-items: start; gap: 10px; margin-bottom: 10px; }
        .qts-visto-box { border: 1.5px solid #000000; padding: 6px 8px; font-size: 9.5px; line-height: 1.3; text-align: center; background-color: #ffffff; color: #000000; }
        .qts-visto-linha { border-top: 1px solid #000000; margin-top: 14px; padding-top: 2px; font-size: 9.5px; font-weight: bold; }
        .qts-titulo-oficial { text-align: center; line-height: 1.3; color: #000000; }
        .qts-titulo-oficial div { font-weight: 800; font-size: 11.5px; text-transform: uppercase; }
        .qts-table { width: 100%; border-collapse: collapse; background-color: #ffffff; color: #000000; font-size: 10.5px; text-align: center; }
        .qts-table th { border: 1px solid #000000; padding: 5px 6px; background-color: #d9d9d9; font-weight: 800; text-transform: uppercase; color: #000000; min-width: 112px; white-space: nowrap; }
        .qts-table td { border: 1px solid #000000; padding: 4px; min-height: 50px; height: auto; vertical-align: middle; color: #000000; background-color: #ffffff; word-break: normal; overflow-wrap: break-word; }
        .qts-horario { font-weight: 700; background-color: #ffffff !important; color: #000000 !important; min-width: 96px; width: 96px; white-space: nowrap; }
        .qts-rotina-row td { height: 22px !important; min-height: 22px !important; padding: 3px 6px !important; font-size: 9.5px; font-weight: 700; text-transform: uppercase; color: #000000 !important; }
        .qts-rotina-faixa, .qts-rotina-faixa td { background-color: #c6c6c6 !important; color: #000000 !important; }
        .qts-rotina-branca, .qts-rotina-branca td { background-color: #ffffff !important; color: #000000 !important; }
        .qts-card-aula {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          gap: 3px;
          width: 100%;
          min-height: 40px;
          padding: 4px 5px;
          border-radius: 4px;
          line-height: 1.2;
          text-align: center;
        }
        .qts-card-aula--minha {
          background-color: #e2efe5;
          border: 1.5px solid #2e7d32;
          color: #0f291e;
          font-weight: 700;
        }
        .qts-card-aula--outra {
          background-color: #f8fafc;
          border: 1.5px solid #64748b;
          color: #111111;
          font-weight: 700;
        }
        .qts-card-aula--nao-ministrada {
          background-color: #fee2e2;
          border: 1.5px solid #b91c1c;
          color: #7f1d1d;
          font-weight: 700;
        }
        .qts-card-aula--aberta {
          background-color: #fef9c3;
          border: 1.5px dashed #ca8a04;
          color: #713f12;
          font-weight: 700;
        }
        .qts-card-aula--fechada {
          background-color: #f1f5f9;
          border: 1px solid #94a3b8;
          color: #475569;
          font-weight: 700;
        }
        .qts-aula-aberta-clicavel { cursor: pointer; }
        .qts-aula-aberta-clicavel .qts-card-aula--aberta:hover { background-color: #fde047; }
        .qts-celula-clicavel { cursor: pointer; }
        .qts-celula-clicavel:hover { background-color: #f8fafc !important; }
        .qts-celula-marcada { background-color: #eff6ff !important; min-width: 165px; }
        .qts-card-aula--marcada {
          background-color: #dbeafe;
          border: 1.5px solid #1d4ed8;
          color: #111111;
          gap: 5px;
          padding: 6px;
        }
        .qts-rodape-oficial {
          margin-top: 10px;
          color: #000000;
          font-size: 10px;
          line-height: 1.35;
        }
        .qts-rodape-data {
          text-align: left;
          padding-left: 16px;
          margin-bottom: 6px;
        }
        .qts-rodape-assinatura {
          text-align: center;
        }
        @media (max-width: 640px) {
          .coordenacao-header { padding: 12px 14px !important; }
          .coordenacao-header h1 { font-size: 15px !important; }
          .coordenacao-section { padding: 14px 10px !important; }
        }
        @media print {
          @page { size: A4 landscape; margin: 5mm; }
          .qts-scroll-wrap { overflow: visible; }
          .qts-folha-oficial { min-width: 0; }
        }
      `}</style>

      <header className="coordenacao-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '14px 24px', backgroundImage: `linear-gradient(rgba(10, 30, 56, 0.88), rgba(10, 30, 56, 0.94)), url(${bgCadetes})`, backgroundSize: 'cover', backgroundPosition: 'center 25%', backgroundColor: cores.painel, borderBottom: `1px solid ${cores.borda}`, position: 'sticky', top: 0, zIndex: 10, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img src={brasaoApm} alt="Brasão da Academia" style={{ width: '42px', height: 'auto', flexShrink: 0 }} />
          <div>
            <h1 style={{ margin: 0, fontSize: '18px', color: cores.texto }}>Coordenação e Quadro de Trabalho Semanal</h1>
            <p style={{ margin: 0, fontSize: '11px', color: cores.textoMuted, textTransform: 'uppercase', letterSpacing: '1px' }}>Academia de Polícia Militar — Bahia</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={() => navigate('/painel')}
            style={{ padding: '8px 14px', backgroundColor: cores.painelAlt, border: `1px solid ${cores.ouro}`, color: cores.ouro, borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px', whiteSpace: 'nowrap' }}
          >
            ← Voltar ao Painel
          </button>
        </div>
      </header>

      <main className="coordenacao-main">
        <section className="coordenacao-section" style={{ padding: '20px', backgroundColor: '#e2e8f0', border: `1px solid ${cores.borda}`, borderRadius: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderBottom: `2px solid ${cores.bgDark}`, paddingBottom: '12px', marginBottom: '16px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: '16px', color: cores.bgDark, fontWeight: 'bold' }}>
                  {isAdmin ? 'QUADRO DE TRABALHO SEMANAL GERAL (QTS)' : 'MEU QUADRO DE TRABALHO SEMANAL (QTS)'}
                </h2>
                {podeExibirTabelaQTS && qtsSemanaFechado && (
                  <span style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    backgroundColor: '#fee2e2',
                    border: '1px solid #991b1b',
                    color: '#991b1b',
                    fontSize: '11px',
                    fontWeight: 'bold'
                  }}>
                    🔒 QTS FECHADO · SEMANA {numeroSemanaExibido}
                  </span>
                )}
              </div>
              <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#334155' }}>
                Semana exibida: <strong>{formatarDataBR(segundaSemana)}</strong> (Segunda) a <strong>{formatarDataBR(sabadoSemana)}</strong> (Sábado).
                {isAdmin
                  ? ' Clique em um horário livre para abrir ou em um horário já preenchido para alterar/descontabilizar.'
                  : (qtsSemanaFechado
                    ? ' Este QTS foi fechado pela coordenação; não é mais possível pegar horários.'
                    : ((instrutorPertenceAoPelotao || minhasMaterias.length > 0)
                      ? ' Clique em um horário disponível na grade para escolher sua matéria deste pelotão e assumir.'
                      : ' Selecione um pelotão vinculado ao seu perfil para assumir horários.'))}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', flex: 1, justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <label htmlFor="filtro-turma" style={{ fontSize: '12px', fontWeight: 'bold', color: cores.bgDark }}>
                    Turma:
                  </label>
                  <select
                    id="filtro-turma"
                    value={filtroTurma}
                    onChange={(e) => handleTrocarTurmaFiltro(e.target.value)}
                    style={{ padding: '6px 10px', borderRadius: '4px', border: `1px solid ${cores.bgDark}`, backgroundColor: '#fff', color: cores.textoEscuro, fontSize: '12px', minWidth: '150px' }}
                  >
                    <option value="">
                      {turmasDisponiveisParaSelecao.length > 0 ? 'Selecione a Turma...' : 'Nenhuma turma vinculada'}
                    </option>
                    {turmasDisponiveisParaSelecao.map(t => (
                      <option key={t.id} value={t.id}>{t.nome}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <label htmlFor="filtro-pelotao" style={{ fontSize: '12px', fontWeight: 'bold', color: cores.bgDark }}>
                    Pelotão:
                  </label>
                  <select
                    id="filtro-pelotao"
                    value={isAdmin ? (pelotaoAbertura || filtroPelotao) : filtroPelotao}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFiltroPelotao(val);
                      if (isAdmin) setPelotaoAbertura(val);
                      setSlotAssumindoChave(null);
                      setAulaEmEdicaoChave(null);
                      setMateriaEscolhidaNaGrade('');
                      setSemanaContadaAoFechar(null);
                      setMensagemCadastroAula('');
                    }}
                    disabled={!filtroTurma && !(isAdmin && pelotaoAbertura)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '4px',
                      border: `1px solid ${cores.bgDark}`,
                      backgroundColor: (filtroTurma || (isAdmin && pelotaoAbertura)) ? '#fff' : '#cbd5e1',
                      color: cores.textoEscuro,
                      fontSize: '12px',
                      minWidth: '150px',
                      cursor: (filtroTurma || (isAdmin && pelotaoAbertura)) ? 'pointer' : 'not-allowed'
                    }}
                  >
                    <option value="">
                      {(filtroTurma || (isAdmin && pelotaoAbertura))
                        ? (pelotoesDaTurmaFiltrada.length > 0 ? 'Selecione o Pelotão...' : 'Nenhum pelotão vinculado')
                        : 'Escolha a Turma antes'}
                    </option>
                    {pelotoesDaTurmaFiltrada.map(p => (
                      <option key={p.id} value={p.id}>{p.nome}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginLeft: 'auto' }}>
                {isAdmin && podeExibirTabelaQTS && (
                  <button
                    type="button"
                    onClick={handleFecharOuReabrirQTS}
                    disabled={alterandoStatusQts}
                    style={{
                      padding: '7px 12px',
                      backgroundColor: qtsSemanaFechado ? '#15803d' : '#991b1b',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '5px',
                      fontWeight: 'bold',
                      fontSize: '12px',
                      cursor: alterandoStatusQts ? 'wait' : 'pointer'
                    }}
                  >
                    {alterandoStatusQts
                      ? 'Aguarde...'
                      : (qtsSemanaFechado ? '🔓 Reabrir QTS' : '🔒 Fechar QTS')}
                  </button>
                )}

                {podeExibirTabelaQTS && (
                  <button
                    type="button"
                    onClick={handleGerarPdfQTS}
                    disabled={gerandoPdf}
                    style={{
                      padding: '7px 12px',
                      backgroundColor: cores.bgDark,
                      color: cores.ouro,
                      border: `1px solid ${cores.bgDark}`,
                      borderRadius: '5px',
                      fontWeight: 'bold',
                      fontSize: '12px',
                      cursor: gerandoPdf ? 'wait' : 'pointer'
                    }}
                  >
                    {gerandoPdf ? 'Gerando PDF...' : '📄 Gerar PDF (Paisagem)'}
                  </button>
                )}

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => navigate('/coordenacao/instrutores-materias', {
                      state: { turmaId: filtroTurma, pelotaoId: pelotaoAtivoFiltro }
                    })}
                    style={{
                      padding: '7px 14px',
                      backgroundColor: cores.painel,
                      color: '#ffffff',
                      border: `1px solid ${cores.bgDark}`,
                      borderRadius: '5px',
                      fontWeight: 'bold',
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    👥 Instrutores e Matérias →
                  </button>
                )}
              </div>
            </div>
          </div>

          {isAdmin ? (
            <form onSubmit={handlePublicarCelulasMarcadas} style={{ backgroundColor: '#f8fafc', border: '1px solid #94a3b8', borderRadius: '8px', padding: '14px', marginBottom: '16px', color: cores.textoEscuro }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
                {renderNavegadorSemana()}

                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '170px' }}>
                    <label htmlFor="qts-pelotao-abertura" style={{ fontSize: '13px', color: '#334155', fontWeight: 'bold' }}>
                      Pelotão Alvo
                    </label>
                    <select
                      id="qts-pelotao-abertura"
                      value={pelotaoAbertura}
                      disabled={!filtroTurma}
                      onChange={(e) => {
                        setPelotaoAbertura(e.target.value);
                        setFiltroPelotao(e.target.value);
                        setAulaEmEdicaoChave(null);
                        setSemanaContadaAoFechar(null);
                      }}
                      style={{
                        ...inputStyle,
                        padding: '8px 10px',
                        backgroundColor: filtroTurma ? '#fff' : '#cbd5e1',
                        color: cores.textoEscuro,
                        border: '1px solid #475569',
                        cursor: filtroTurma ? 'pointer' : 'not-allowed'
                      }}
                    >
                      <option value="">
                        {filtroTurma ? 'Selecione o Pelotão...' : 'Escolha a Turma antes'}
                      </option>
                      {pelotoesDaTurmaFiltrada.map(p => (
                        <option key={p.id} value={p.id}>{p.nome}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={publicandoSlots || qtsSemanaFechado}
                    style={{
                      ...submitButtonStyle,
                      padding: '9px 16px',
                      opacity: qtsSemanaFechado ? 0.55 : 1,
                      cursor: qtsSemanaFechado ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {publicandoSlots ? 'Postando...' : `Postar ${totalCelulasMarcadas > 0 ? totalCelulasMarcadas : ''} Horário(s)`}
                  </button>

                  {totalCelulasMarcadas > 0 && (
                    <button
                      type="button"
                      onClick={() => setCelulasMarcadas({})}
                      style={{ padding: '9px 12px', backgroundColor: '#fff', border: '1px solid #64748b', color: '#1e293b', borderRadius: '5px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                    >
                      Limpar ({totalCelulasMarcadas})
                    </button>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginTop: '10px', fontSize: '12px', color: '#475569' }}>
                <span>
                  {qtsSemanaFechado
                    ? 'QTS fechado: você ainda pode clicar em um horário já preenchido para alterar ou descontabilizar.'
                    : 'Clique nas células vazias para abrir ou em um horário já lançado para editar/descontabilizar.'}
                </span>
                <span><strong>{totalCelulasMarcadas}</strong> célula(s) marcada(s) na grelha</span>
              </div>

              {mensagemCadastroAula && (
                <div role="status" style={{ marginTop: '8px', fontWeight: 'bold', fontSize: '13px', color: mensagemCadastroAula.startsWith('Erro') ? '#b91c1c' : '#15803d' }}>
                  {mensagemCadastroAula}
                </div>
              )}
            </form>
          ) : (
            <div style={{ backgroundColor: '#f8fafc', border: '1px solid #94a3b8', borderRadius: '8px', padding: '14px', marginBottom: '16px', color: cores.textoEscuro }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                {renderNavegadorSemana()}

                <div style={{ fontSize: '12px', color: '#334155', fontWeight: 'bold' }}>
                  {podeExibirTabelaQTS
                    ? (minhasMaterias.length > 0
                      ? `${minhasMaterias.length} matéria(s) vinculada(s) a este pelotão`
                      : 'Nenhuma matéria vinculada a este pelotão.')
                    : 'Selecione Turma e Pelotão para ver suas matérias do pelotão'}
                </div>
              </div>

              {mensagemCadastroAula && (
                <div role="status" style={{ marginTop: '8px', fontWeight: 'bold', fontSize: '13px', color: mensagemCadastroAula.startsWith('Erro') ? '#b91c1c' : '#15803d' }}>
                  {mensagemCadastroAula}
                </div>
              )}
            </div>
          )}

          {carregando ? (
            <p style={{ color: cores.textoEscuro, textAlign: 'center', padding: '20px 0' }}>Carregando grade...</p>
          ) : !podeExibirTabelaQTS ? (
            <div style={{ backgroundColor: '#f8fafc', border: '1px dashed #64748b', borderRadius: '8px', padding: '32px 16px', textAlign: 'center', color: '#334155' }}>
              <p style={{ margin: '0 0 6px 0', fontWeight: 'bold', fontSize: '14px' }}>
                {isAdmin
                  ? 'Selecione a Turma e o Pelotão acima para visualizar ou abrir horários no QTS.'
                  : 'Selecione a Turma e o Pelotão em que você atua para visualizar a grade e assumir horários disponíveis.'}
              </p>
              <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
                A grelha semanal (Segunda a Sábado) será exibida assim que a turma e o pelotão forem selecionados.
              </p>
            </div>
          ) : (
            <div className="qts-scroll-wrap">
              <div className="qts-folha-oficial" ref={folhaQtsRef}>
                <div className="qts-topo-oficial">
                  <div className="qts-visto-box">
                    <div>VISTO EM ____/____/______</div>
                    <div className="qts-visto-linha">Chefe da Divisão de Ensino</div>
                  </div>

                  <div className="qts-titulo-oficial">
                    <div>POLÍCIA MILITAR DA BAHIA</div>
                    <div>ACADEMIA DE POLÍCIA MILITAR</div>
                    <div>
                      QUADRO DE TRABALHO SEMANAL – {formatarDiaMesOficial(segundaSemana)} a {formatarDiaMesOficial(sabadoSemana)} (SEMANA {numeroSemanaExibido})
                    </div>
                    <div>
                      {nomePelotaoCabecalho ? `${nomePelotaoCabecalho} (${nomeTurmaCabecalho})` : nomeTurmaCabecalho}
                    </div>
                  </div>

                  <div style={{ display: 'none' }} aria-hidden="true" />
                </div>

                <table className="qts-table">
                  <thead>
                    <tr>
                      <th className="qts-horario">HORÁRIOS/DIAS</th>
                      {DIAS_SEMANA.map(dia => {
                        const dataColuna = calcularDataParaDiaDaSemana(dataAbertura, dia);
                        return (
                          <th key={dia}>
                            {formatarDiaMesOficial(dataColuna)}-{SUFIXO_ORDINAL_DIA[dia]}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {LINHAS_QTS_OFICIAL.map((linha, idxLinha) => {
                      if (linha.tipo === 'rotina') {
                        return (
                          <tr
                            key={`rotina-${idxLinha}`}
                            className={`qts-rotina-row ${linha.faixaCinza ? 'qts-rotina-faixa' : 'qts-rotina-branca'}`}
                          >
                            <td className="qts-horario">{linha.horario}</td>
                            <td colSpan={6}>{linha.titulo}</td>
                          </tr>
                        );
                      }

                      const { horarioPadrao, rotuloHorario } = linha;
                      const slotInicioMin = tempoParaMinutos(horarioPadrao.split(' às ')[0]);
                      const slotFimMin = tempoParaMinutos(horarioPadrao.split(' às ')[1]);

                      return (
                        <tr key={horarioPadrao}>
                          <td className="qts-horario">{rotuloHorario}</td>

                          {DIAS_SEMANA.map(dia => {
                            const chave = `${horarioPadrao}__${dia}`;
                            const marcacao = celulasMarcadas[chave];

                            const aulaNesteSlot = aulasFiltradas.find(aula => {
                              if (!aula.data) return false;
                              if (getDiaDaSemana(aula.data) !== dia) return false;
                              const aulaIniMin = tempoParaMinutos(aula.horarioInicio);
                              const aulaFimMin = tempoParaMinutos(aula.horarioFim);
                              return (slotInicioMin >= aulaIniMin && slotFimMin <= aulaFimMin);
                            });

                            const statusSlot = String(aulaNesteSlot?.status || '').toUpperCase();
                            const instrucaoDefinida = aulaNesteSlot?.instrucaoAvulsa
                              ? String(aulaNesteSlot.instrucaoAvulsa).trim()
                              : '';
                            const temInstrucaoDefinida = Boolean(instrucaoDefinida);
                            const slotBloqueadoPorFechamento =
                              qtsSemanaFechado || statusSlot === 'FECHADA';

                            const podeInstrutorAssumir = Boolean(
                              aulaNesteSlot &&
                              (!isAdmin || minhasMaterias.length > 0) &&
                              (instrutorPertenceAoPelotao || minhasMaterias.length > 0) &&
                              statusSlot === 'ABERTA' &&
                              !temInstrucaoDefinida &&
                              !slotBloqueadoPorFechamento
                            );

                            const estaEditandoEstaAula = Boolean(
                              isAdmin && aulaNesteSlot && aulaEmEdicaoChave === chave
                            );

                            let conteudo = '-';
                            let classeCelula =
                              isAdmin && !aulaNesteSlot && !qtsSemanaFechado
                                ? 'qts-celula-clicavel'
                                : (isAdmin && aulaNesteSlot ? 'qts-celula-clicavel' : '');

                            if (marcacao && !aulaNesteSlot) {
                              classeCelula = 'qts-celula-marcada';
                              const modoMarcacao = marcacao.modo || 'INSTRUCAO';
                              const materiasDisponiveisMarcacao = getMateriasDoInstrutor(marcacao.instrutorId, {
                                pelotaoId: pelotaoAtivoFiltro
                              });

                              conteudo = (
                                <div
                                  className="qts-card-aula qts-card-aula--marcada"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', fontSize: '9.5px', fontWeight: 'bold', gap: '4px' }}>
                                    <select
                                      value={modoMarcacao}
                                      onChange={(e) => atualizarCampoMarcacao(chave, {
                                        modo: e.target.value,
                                        ...(e.target.value === 'INSTRUCAO' ? { instrutorId: '', materiaId: '' } : { nomeInstrucao: '' })
                                      })}
                                      aria-label={`Tipo de lançamento em ${dia} às ${horarioPadrao}`}
                                      style={{
                                        flex: 1,
                                        minWidth: 0,
                                        padding: '2px 4px',
                                        fontSize: '9.5px',
                                        border: '1px solid #1d4ed8',
                                        borderRadius: '3px',
                                        backgroundColor: '#fff',
                                        color: '#111111',
                                        fontWeight: 'bold'
                                      }}
                                    >
                                      <option value="INSTRUCAO">Instrução</option>
                                      <option value="INSTRUTOR">Instrutor/Matéria</option>
                                    </select>

                                    <button
                                      type="button"
                                      onClick={() => toggleCelulaQTS(horarioPadrao, dia)}
                                      style={{ background: 'none', border: 'none', color: '#991b1b', fontWeight: 'bold', cursor: 'pointer', padding: '0 3px', fontSize: '12px', flexShrink: 0 }}
                                      title="Desmarcar horário"
                                    >
                                      ✕
                                    </button>
                                  </div>

                                  {modoMarcacao === 'INSTRUTOR' ? (
                                    <>
                                      <select
                                        value={marcacao.instrutorId || ''}
                                        onChange={(e) => {
                                          const novoInstrutorId = e.target.value;
                                          const mats = getMateriasDoInstrutor(novoInstrutorId, {
                                            pelotaoId: pelotaoAtivoFiltro
                                          });
                                          atualizarCampoMarcacao(chave, {
                                            instrutorId: novoInstrutorId,
                                            materiaId: mats.length === 1 ? String(mats[0].id) : ''
                                          });
                                        }}
                                        aria-label={`Selecionar instrutor em ${dia} às ${horarioPadrao}`}
                                        style={{
                                          width: '100%',
                                          padding: '3px 4px',
                                          fontSize: '9.5px',
                                          border: '1px solid #1d4ed8',
                                          borderRadius: '3px',
                                          backgroundColor: '#fff',
                                          color: '#111111'
                                        }}
                                      >
                                        <option value="">Instrutor...</option>
                                        {listaInstrutores.map(inst => (
                                          <option key={inst.id} value={inst.id}>
                                            {inst.nomeGuerra || inst.nome}
                                          </option>
                                        ))}
                                      </select>

                                      <select
                                        value={marcacao.materiaId || ''}
                                        onChange={(e) => atualizarCampoMarcacao(chave, {
                                          materiaId: e.target.value
                                        })}
                                        disabled={!marcacao.instrutorId}
                                        aria-label={`Selecionar matéria em ${dia} às ${horarioPadrao}`}
                                        style={{
                                          width: '100%',
                                          padding: '3px 4px',
                                          fontSize: '9.5px',
                                          border: '1px solid #1d4ed8',
                                          borderRadius: '3px',
                                          backgroundColor: marcacao.instrutorId ? '#fff' : '#e2e8f0',
                                          color: '#111111'
                                        }}
                                      >
                                        <option value="">
                                          {!marcacao.instrutorId
                                            ? 'Escolha instrutor'
                                            : materiasDisponiveisMarcacao.length === 0
                                              ? 'Sem matéria vinculada'
                                              : 'Matéria...'}
                                        </option>
                                        {materiasDisponiveisMarcacao.map(mat => (
                                          <option key={mat.id} value={mat.id}>
                                            {mat.nome}
                                          </option>
                                        ))}
                                      </select>
                                    </>
                                  ) : (
                                    <input
                                      type="text"
                                      placeholder="Nome da instrução..."
                                      value={marcacao.nomeInstrucao}
                                      onChange={(e) => atualizarCampoMarcacao(chave, { nomeInstrucao: e.target.value })}
                                      aria-label={`Nome da instrução em ${dia} às ${horarioPadrao}`}
                                      style={{
                                        width: '100%',
                                        padding: '4px 6px',
                                        fontSize: '10px',
                                        border: '1px solid #1d4ed8',
                                        borderRadius: '3px',
                                        backgroundColor: '#fff',
                                        color: '#111111'
                                      }}
                                    />
                                  )}
                                </div>
                              );
                            } else if (aulaNesteSlot) {
                              if (estaEditandoEstaAula) {
                                classeCelula = 'qts-celula-marcada';
                                const materiasEdicao = getMateriasDoInstrutor(formEdicaoAula.instrutorId, {
                                  pelotaoId: pelotaoAtivoFiltro
                                });

                                conteudo = (
                                  <div
                                    className="qts-card-aula qts-card-aula--marcada"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', fontSize: '9.5px', fontWeight: 'bold', gap: '4px' }}>
                                      <select
                                        value={formEdicaoAula.modo}
                                        onChange={(e) => setFormEdicaoAula(prev => ({
                                          ...prev,
                                          modo: e.target.value,
                                          ...(e.target.value === 'INSTRUCAO'
                                            ? { instrutorId: '', materiaId: '' }
                                            : { nomeInstrucao: '' })
                                        }))}
                                        aria-label={`Modo de alteração em ${dia} às ${horarioPadrao}`}
                                        style={{
                                          flex: 1,
                                          minWidth: 0,
                                          padding: '2px 4px',
                                          fontSize: '9.5px',
                                          border: '1px solid #1d4ed8',
                                          borderRadius: '3px',
                                          backgroundColor: '#fff',
                                          color: '#111111',
                                          fontWeight: 'bold'
                                        }}
                                      >
                                        <option value="INSTRUTOR">Instrutor/Matéria</option>
                                        <option value="INSTRUCAO">Instrução</option>
                                      </select>

                                      <button
                                        type="button"
                                        onClick={() => setAulaEmEdicaoChave(null)}
                                        style={{ background: 'none', border: 'none', color: '#991b1b', fontWeight: 'bold', cursor: 'pointer', padding: '0 3px', fontSize: '12px', flexShrink: 0 }}
                                        title="Cancelar alteração"
                                      >
                                        ✕
                                      </button>
                                    </div>

                                    {formEdicaoAula.modo === 'INSTRUTOR' ? (
                                      <>
                                        <select
                                          value={formEdicaoAula.instrutorId}
                                          onChange={(e) => {
                                            const novoInstId = e.target.value;
                                            const mats = getMateriasDoInstrutor(novoInstId, {
                                              pelotaoId: pelotaoAtivoFiltro
                                            });
                                            setFormEdicaoAula(prev => ({
                                              ...prev,
                                              instrutorId: novoInstId,
                                              materiaId: mats.length === 1 ? String(mats[0].id) : ''
                                            }));
                                          }}
                                          aria-label={`Alterar instrutor em ${dia} às ${horarioPadrao}`}
                                          style={{
                                            width: '100%',
                                            padding: '3px 4px',
                                            fontSize: '9.5px',
                                            border: '1px solid #1d4ed8',
                                            borderRadius: '3px',
                                            backgroundColor: '#fff',
                                            color: '#111111'
                                          }}
                                        >
                                          <option value="">Instrutor...</option>
                                          {listaInstrutores.map(inst => (
                                            <option key={inst.id} value={inst.id}>
                                              {inst.nomeGuerra || inst.nome}
                                            </option>
                                          ))}
                                        </select>

                                        <select
                                          value={formEdicaoAula.materiaId}
                                          onChange={(e) => setFormEdicaoAula(prev => ({
                                            ...prev,
                                            materiaId: e.target.value
                                          }))}
                                          disabled={!formEdicaoAula.instrutorId}
                                          aria-label={`Alterar matéria em ${dia} às ${horarioPadrao}`}
                                          style={{
                                            width: '100%',
                                            padding: '3px 4px',
                                            fontSize: '9.5px',
                                            border: '1px solid #1d4ed8',
                                            borderRadius: '3px',
                                            backgroundColor: formEdicaoAula.instrutorId ? '#fff' : '#e2e8f0',
                                            color: '#111111'
                                          }}
                                        >
                                          <option value="">
                                            {!formEdicaoAula.instrutorId
                                              ? 'Escolha instrutor'
                                              : materiasEdicao.length === 0
                                                ? 'Sem matéria vinculada'
                                                : 'Matéria...'}
                                          </option>
                                          {materiasEdicao.map(mat => (
                                            <option key={mat.id} value={mat.id}>
                                              {mat.nome}
                                            </option>
                                          ))}
                                        </select>
                                      </>
                                    ) : (
                                      <input
                                        type="text"
                                        placeholder="Nome da instrução..."
                                        value={formEdicaoAula.nomeInstrucao}
                                        onChange={(e) => setFormEdicaoAula(prev => ({
                                          ...prev,
                                          nomeInstrucao: e.target.value
                                        }))}
                                        aria-label={`Alterar instrução em ${dia} às ${horarioPadrao}`}
                                        style={{
                                          width: '100%',
                                          padding: '4px 6px',
                                          fontSize: '10px',
                                          border: '1px solid #1d4ed8',
                                          borderRadius: '3px',
                                          backgroundColor: '#fff',
                                          color: '#111111'
                                        }}
                                      />
                                    )}

                                    <label
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        width: '100%',
                                        fontSize: '9px',
                                        fontWeight: 'bold',
                                        color: '#7f1d1d',
                                        cursor: 'pointer',
                                        textAlign: 'left'
                                      }}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={Boolean(formEdicaoAula.naoMinistrada)}
                                        onChange={(e) => setFormEdicaoAula(prev => ({
                                          ...prev,
                                          naoMinistrada: e.target.checked
                                        }))}
                                      />
                                      <span>Aula não ministrada (descontabilizar)</span>
                                    </label>

                                    <button
                                      type="button"
                                      disabled={salvandoEdicaoAula}
                                      onClick={() => handleSalvarEdicaoAulaCoordenador(aulaNesteSlot)}
                                      style={{
                                        width: '100%',
                                        padding: '4px 8px',
                                        fontSize: '10px',
                                        fontWeight: 'bold',
                                        backgroundColor: '#15803d',
                                        color: '#fff',
                                        border: 'none',
                                        borderRadius: '3px',
                                        cursor: salvandoEdicaoAula ? 'wait' : 'pointer'
                                      }}
                                    >
                                      {salvandoEdicaoAula ? 'Salvando...' : 'Salvar'}
                                    </button>
                                  </div>
                                );
                              } else {
                                const aulaNaoMinistrada = Boolean(aulaNesteSlot.naoMinistrada);
                                const temInstrutorVinculado =
                                  aulaNesteSlot.instrutorId != null ||
                                  Boolean(aulaNesteSlot.instrutor?.id) ||
                                  Boolean(aulaNesteSlot.instrutorNome);

                                if ((statusSlot === 'ABERTA' || statusSlot === 'FECHADA') && !temInstrucaoDefinida && !temInstrutorVinculado) {
                                  if (slotBloqueadoPorFechamento) {
                                    conteudo = (
                                      <div className="qts-card-aula qts-card-aula--fechada">
                                        <span style={{ fontSize: '9.5px' }}>HORÁRIO NÃO PREENCHIDO</span>
                                        <span style={{ fontSize: '8.5px' }}>QTS Fechado</span>
                                      </div>
                                    );
                                  } else {
                                    const tituloAberta = 'HORÁRIO DISPONÍVEL';
                                    const estaAssumindoEsteSlot = podeInstrutorAssumir && slotAssumindoChave === chave;
                                    if (podeInstrutorAssumir) {
                                      classeCelula = 'qts-aula-aberta-clicavel';
                                    }

                                    if (estaAssumindoEsteSlot) {
                                      conteudo = (
                                        <div
                                          className="qts-card-aula qts-card-aula--aberta"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <div style={{ fontSize: '9.5px', fontWeight: 'bold' }}>{tituloAberta}</div>
                                          {minhasMaterias.length > 0 ? (
                                            <>
                                              <select
                                                value={materiaEscolhidaNaGrade}
                                                onChange={(e) => setMateriaEscolhidaNaGrade(e.target.value)}
                                                aria-label={`Selecionar matéria para ${dia} às ${horarioPadrao}`}
                                                style={{
                                                  width: '100%',
                                                  padding: '3px 4px',
                                                  fontSize: '9.5px',
                                                  border: '1px solid #111',
                                                  borderRadius: '3px',
                                                  backgroundColor: '#fff',
                                                  color: '#111'
                                                }}
                                              >
                                                <option value="">Escolha a matéria...</option>
                                                {minhasMaterias.map(m => (
                                                  <option key={m.id} value={m.id}>{m.nome}</option>
                                                ))}
                                              </select>
                                              <div style={{ display: 'flex', gap: '4px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                                <button
                                                  type="button"
                                                  disabled={assumindoAula}
                                                  onClick={() => handleConfirmarAssumirNaGrade(aulaNesteSlot)}
                                                  style={{
                                                    padding: '3px 8px',
                                                    fontSize: '9.5px',
                                                    fontWeight: 'bold',
                                                    backgroundColor: '#15803d',
                                                    color: '#fff',
                                                    border: 'none',
                                                    borderRadius: '3px',
                                                    cursor: 'pointer'
                                                  }}
                                                >
                                                  {assumindoAula ? '...' : 'Assumir'}
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setSlotAssumindoChave(null);
                                                    setMateriaEscolhidaNaGrade('');
                                                  }}
                                                  style={{
                                                    padding: '3px 8px',
                                                    fontSize: '9.5px',
                                                    fontWeight: 'bold',
                                                    backgroundColor: '#e2e8f0',
                                                    color: '#111',
                                                    border: '1px solid #64748b',
                                                    borderRadius: '3px',
                                                    cursor: 'pointer'
                                                  }}
                                                >
                                                  Cancelar
                                                </button>
                                              </div>
                                            </>
                                          ) : (
                                            <div style={{ fontSize: '8.5px', color: '#991b1b' }}>
                                              Sem matéria vinculada a este pelotão
                                            </div>
                                          )}
                                        </div>
                                      );
                                    } else {
                                      conteudo = (
                                        <div className="qts-card-aula qts-card-aula--aberta">
                                          <span style={{ fontSize: '9.5px' }}>{tituloAberta}</span>
                                          {podeInstrutorAssumir && (
                                            <span style={{ fontSize: '8.5px', color: '#854d0e' }}>Clique para pegar</span>
                                          )}
                                        </div>
                                      );
                                    }
                                  }
                                } else if ((statusSlot === 'ABERTA' || statusSlot === 'FECHADA') && temInstrucaoDefinida && !temInstrutorVinculado) {
                                  conteudo = (
                                    <div className="qts-card-aula qts-card-aula--outra">
                                      <span style={{ fontWeight: 'bold', fontSize: '9.5px', textTransform: 'uppercase' }}>
                                        {instrucaoDefinida.toUpperCase()}
                                      </span>
                                    </div>
                                  );
                                } else {
                                  const instrutorIdResolvido = aulaNesteSlot.instrutorId ?? aulaNesteSlot.instrutor?.id;
                                  const materiaIdResolvido = aulaNesteSlot.materiaId ?? aulaNesteSlot.materia?.id;
                                  const ehMinhaAula = instrutorIdResolvido != null && String(instrutorIdResolvido) === String(usuario?.id);

                                  const materiaEncontrada = listaMaterias.find(
                                    m => materiaIdResolvido != null && String(m.id) === String(materiaIdResolvido)
                                  );
                                  const instrutorEncontrado = listaInstrutores.find(
                                    i => instrutorIdResolvido != null && String(i.id) === String(instrutorIdResolvido)
                                  );

                                  const nomeMateria =
                                    aulaNesteSlot.instrucaoAvulsa ||
                                    aulaNesteSlot.materiaNome ||
                                    aulaNesteSlot.materia?.nome ||
                                    materiaEncontrada?.nome ||
                                    '';

                                  const nomeInstrutor =
                                    aulaNesteSlot.instrutorNome ||
                                    aulaNesteSlot.instrutor?.nomeGuerra ||
                                    aulaNesteSlot.instrutor?.nome ||
                                    instrutorEncontrado?.nomeGuerra ||
                                    instrutorEncontrado?.nome ||
                                    (ehMinhaAula ? (usuario?.nomeGuerra || usuario?.nome) : '') ||
                                    (instrutorIdResolvido != null ? `Instrutor ${instrutorIdResolvido}` : '');

                                  const classeCard = aulaNaoMinistrada
                                    ? 'qts-card-aula--nao-ministrada'
                                    : (ehMinhaAula || !isAdmin ? 'qts-card-aula--minha' : 'qts-card-aula--outra');

                                  conteudo = (
                                    <div className={`qts-card-aula ${classeCard}`}>
                                      {nomeMateria && (
                                        <span style={{ fontWeight: 'bold', fontSize: '9.5px', textTransform: 'uppercase' }}>
                                          {nomeMateria}
                                        </span>
                                      )}
                                      {nomeInstrutor && (
                                        <span style={{ fontSize: '9.5px', textTransform: 'uppercase' }}>
                                          {nomeInstrutor}
                                        </span>
                                      )}
                                      {aulaNaoMinistrada && (
                                        <span style={{ fontSize: '8.5px', fontWeight: 'bold' }}>
                                          NÃO MINISTRADA
                                        </span>
                                      )}
                                    </div>
                                  );
                                }
                              }
                            }

                            return (
                              <td
                                key={chave}
                                className={classeCelula}
                                onClick={() => {
                                  if (podeInstrutorAssumir && slotAssumindoChave !== chave) {
                                    setSlotAssumindoChave(chave);
                                    setMateriaEscolhidaNaGrade(minhasMaterias.length === 1 ? String(minhasMaterias[0].id) : '');
                                  } else if (isAdmin && aulaNesteSlot && !estaEditandoEstaAula) {
                                    abrirEdicaoAulaCoordenador(chave, aulaNesteSlot);
                                  } else if (isAdmin && !aulaNesteSlot && !marcacao && !qtsSemanaFechado) {
                                    toggleCelulaQTS(horarioPadrao, dia);
                                  }
                                }}
                              >
                                {conteudo}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="qts-rodape-oficial">
                  <div className="qts-rodape-data">
                    {formatarDataPorExtensoSalvador(new Date())}
                  </div>
                  <div className="qts-rodape-assinatura">
                    <div style={{ fontWeight: 'bold', textTransform: 'uppercase' }}>
                      {nomeCoordenadorAssinatura}
                    </div>
                    <div>
                      {cargoCoordenadorAssinatura}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

const navSemanaBtnStyle = {
  padding: '8px 12px',
  backgroundColor: '#ffffff',
  border: '1px solid #475569',
  color: '#0f172a',
  borderRadius: '5px',
  cursor: 'pointer',
  fontSize: '12px',
  fontWeight: 'bold'
};

const inputStyle = { padding: '11px', borderRadius: '5px', border: `1px solid ${cores.borda}`, backgroundColor: cores.bgDark, color: cores.texto, fontSize: '14px', width: '100%' };
const submitButtonStyle = { padding: '11px 18px', background: `linear-gradient(180deg, ${cores.ouro} 0%, ${cores.ouroEscuro} 100%)`, color: cores.bgDark, border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', alignSelf: 'flex-start' };