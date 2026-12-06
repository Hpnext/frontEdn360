import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import brasaoApm from '../assets/brasao-apm.png';
import bgCadetes from '../assets/bg-login-cadetes.jpg';

const PAPEIS_GESTAO_COORDENACAO = ['ADMIN', 'GESTOR', 'COORDENADOR'];
const PAPEIS_COM_PELOTAO = ['ALUNO', 'INSTRUTOR'];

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
  azulInfo: '#2f6fa8',
  laranja: '#c9691c',
  roxo: '#6f42c1',
  textoMuted: '#9fb8d9',
  texto: '#ffffff'
};

function Campo({ label, htmlFor, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <label htmlFor={htmlFor} style={{ fontSize: '13px', color: cores.textoMuted, fontWeight: 'bold' }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function AcaoRapida({ icon, label, onClick, color }) {
  return (
    <button onClick={onClick} className="acao-rapida" style={{ borderTop: `3px solid ${color}` }}>
      <span aria-hidden="true" style={{ fontSize: '22px' }}>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

const estadoInicialInstrutor = {
  nome: '',
  matricula: '',
  nomeGuerra: '',
  email: '',
  telefone: '',
  senha: '',
  situacao: 'ATIVO',
  turmaId: '',
  turmasIds: [],
  pelotaoId: '',
  pelotoesIds: [],
  papel: 'INSTRUTOR'
};

const estadoInicialVinculoInstrutor = {
  instrutorId: '',
  turmaId: '',
  pelotoesIds: []
};

const estadoInicialMateria = {
  nome: '',
  cargaHorariaTotal: '',
  semestreId: '',
  instrutorId: '',
  turmaId: '',
  pelotaoIds: []
};

export default function Painel() {
  const [usuario, setUsuario] = useState(null);
  const [statusDaTela, setStatusDaTela] = useState('Buscando dados no servidor...');
  const [erroCarregamento, setErroCarregamento] = useState(false);

  const [turmas, setTurmas] = useState([]);
  const [listaSemestres, setListaSemestres] = useState([]);
  const [listaInstrutores, setListaInstrutores] = useState([]);

  const navigate = useNavigate();
  const [formularioAtivo, setFormularioAtivo] = useState(null);

  const [mensagemCadastroUsuario, setMensagemCadastroUsuario] = useState('');
  const [novoUsuario, setNovoUsuario] = useState({ nome: '', matricula: '', nomeGuerra: '', email: '', telefone: '', senha: '', papel: 'ALUNO', turmaId: '', situacao: 'ATIVO', pelotaoId: '' });
  const [pelotoesTurmaSelecionada, setPelotoesTurmaSelecionada] = useState([]);

  const [mensagemCadastroInstrutor, setMensagemCadastroInstrutor] = useState('');
  const [novoInstrutor, setNovoInstrutor] = useState(estadoInicialInstrutor);
  const [pelotoesTurmaSelecionadaInstrutor, setPelotoesTurmaSelecionadaInstrutor] = useState([]);

  const [mensagemVinculoInstrutor, setMensagemVinculoInstrutor] = useState('');
  const [dadosVinculoInstrutor, setDadosVinculoInstrutor] = useState(estadoInicialVinculoInstrutor);
  const [vinculosAtuaisInstrutor, setVinculosAtuaisInstrutor] = useState({ turmas: [], pelotoes: [] });
  const [pelotoesTurmaVinculo, setPelotoesTurmaVinculo] = useState([]);
  const [carregandoVinculosExistentes, setCarregandoVinculosExistentes] = useState(false);
  const [salvandoVinculoInstrutor, setSalvandoVinculoInstrutor] = useState(false);

  const [mensagemCadastroTurma, setMensagemCadastroTurma] = useState('');
  const [novaTurma, setNovaTurma] = useState({ nome: '', ano: '1', curso: '', nivelHierarquico: '' });

  const [mensagemCadastroPelotao, setMensagemCadastroPelotao] = useState('');
  const [novoPelotao, setNovoPelotao] = useState({ nome: '', turmaId: '' });

  const [mensagemCadastroSemestre, setMensagemCadastroSemestre] = useState('');
  const [novoSemestre, setNovoSemestre] = useState({ nome: '', dataInicio: '', dataFim: '', ativo: true });

  const [mensagemCadastroMateria, setMensagemCadastroMateria] = useState('');
  const [novaMateria, setNovaMateria] = useState(estadoInicialMateria);

  useEffect(() => {
    api.get('/login/me')
      .then(response => {
        const dadosUsuario = response.data;
        if (dadosUsuario.primeiroAcesso === true || String(dadosUsuario.primeiroAcesso) === 'true') {
          navigate('/primeiro-acesso');
          return;
        }
        setUsuario(dadosUsuario);
        const papelDoUsuario = String(dadosUsuario.papel || dadosUsuario.role || '').trim().toUpperCase();
        localStorage.setItem('papel_usuario', papelDoUsuario);

        const isGestorOuAdmin = PAPEIS_GESTAO_COORDENACAO.includes(papelDoUsuario);
        if (isGestorOuAdmin) {
          carregarTurmas();
          carregarSemestres();
          carregarInstrutores();
        }
      })
      .catch(error => {
        console.error('FALHA na requisição /login/me:', error);
        setStatusDaTela('Erro ao buscar dados.');
        setErroCarregamento(true);
      });
  }, [navigate]);

  const papelNormalizado = String(usuario?.papel || usuario?.role || '').trim().toUpperCase();
  const isAdmin = Boolean(usuario && PAPEIS_GESTAO_COORDENACAO.includes(papelNormalizado));
  const isInstrutor = Boolean(usuario && (papelNormalizado === 'INSTRUTOR' || isAdmin));

  const carregarTurmas = () => { api.get('/turmas').then(res => setTurmas(res.data)).catch(console.error); };
  const carregarSemestres = () => { api.get('/semestres').then(res => setListaSemestres(res.data)).catch(console.error); };
  const carregarInstrutores = () => { api.get('/instrutores').then(res => setListaInstrutores(res.data)).catch(console.error); };

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('papel_usuario');
    navigate('/login');
  };

  const formatarDataParaJava = (dataStr) => {
    if (!dataStr) return '';
    if (dataStr.includes('/')) {
      const [dia, mes, ano] = dataStr.split('/');
      return `${ano}-${mes}-${dia}`;
    }
    return dataStr;
  };

  const exigePelotaoUsuario = PAPEIS_COM_PELOTAO.includes(
    String(novoUsuario.papel || '').trim().toUpperCase()
  );

  const handleInputUsuarioChange = (e) => {
    const { name, value } = e.target;
    setMensagemCadastroUsuario('');

    if (name === 'papel') {
      const precisaPelotao = PAPEIS_COM_PELOTAO.includes(String(value).trim().toUpperCase());
      setNovoUsuario(prev => ({
        ...prev,
        papel: value,
        pelotaoId: precisaPelotao ? prev.pelotaoId : ''
      }));
      return;
    }

    if (name === 'turmaId') {
      const turmaSelecionada = turmas.find(t => String(t.id) === value);
      setPelotoesTurmaSelecionada(turmaSelecionada && turmaSelecionada.pelotoes ? turmaSelecionada.pelotoes : []);
      setNovoUsuario(prev => ({ ...prev, turmaId: value, pelotaoId: '' }));
      return;
    }

    setNovoUsuario(prev => ({ ...prev, [name]: value }));
  };

  const handleCadastrarUsuario = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...novoUsuario,
        turmaId: novoUsuario.turmaId ? parseInt(novoUsuario.turmaId, 10) : null,
        pelotaoId: (exigePelotaoUsuario && novoUsuario.pelotaoId)
          ? parseInt(novoUsuario.pelotaoId, 10)
          : null
      };

      await api.post('/usuarios', payload);
      setMensagemCadastroUsuario('Usuário cadastrado com sucesso!');
      setNovoUsuario({ nome: '', matricula: '', nomeGuerra: '', email: '', telefone: '', senha: '', papel: 'ALUNO', turmaId: '', situacao: 'ATIVO', pelotaoId: '' });
      setPelotoesTurmaSelecionada([]);
    } catch (error) {
      setMensagemCadastroUsuario(error.response?.data?.message || 'Erro: Dados inválidos.');
    }
  };

  const encontrarTurmaDoPelotao = (pelotaoId) => {
    const idStr = String(pelotaoId);
    return turmas.find(t => (t.pelotoes || []).some(p => String(p.id) === idStr));
  };

  const handleInputInstrutorChange = (e) => {
    const { name, value } = e.target;
    setMensagemCadastroInstrutor('');

    if (name === 'turmaId') {
      const turmaSelecionada = turmas.find(t => String(t.id) === value);
      setPelotoesTurmaSelecionadaInstrutor(
        turmaSelecionada && turmaSelecionada.pelotoes ? turmaSelecionada.pelotoes : []
      );
      setNovoInstrutor(prev => {
        const turmasAtuais = (prev.turmasIds || []).map(String);
        const proximasTurmas = value
          ? Array.from(new Set([...turmasAtuais, String(value)]))
          : turmasAtuais;
        return {
          ...prev,
          turmaId: value,
          turmasIds: proximasTurmas,
          pelotaoId: ''
        };
      });
      return;
    }

    if (name === 'pelotaoId') {
      setNovoInstrutor(prev => {
        const atualPelotoes = (prev.pelotoesIds || []).map(String);
        const pelotoesAtualizados = value
          ? Array.from(new Set([...atualPelotoes.filter(id => id !== String(prev.pelotaoId)), String(value)]))
          : atualPelotoes.filter(id => id !== String(prev.pelotaoId));

        const turmaDoPelotao = value ? encontrarTurmaDoPelotao(value) : null;
        const turmasAtualizadas = turmaDoPelotao
          ? Array.from(new Set([...(prev.turmasIds || []).map(String), String(turmaDoPelotao.id)]))
          : (prev.turmasIds || []).map(String);

        return {
          ...prev,
          pelotaoId: value,
          pelotoesIds: pelotoesAtualizados,
          turmasIds: turmasAtualizadas
        };
      });
      return;
    }

    setNovoInstrutor(prev => ({ ...prev, [name]: value }));
  };

  const toggleTurmaInstrutor = (turmaId) => {
    const idStr = String(turmaId);
    setMensagemCadastroInstrutor('');
    setNovoInstrutor(prev => {
      const atuais = (prev.turmasIds || []).map(String);
      const existe = atuais.includes(idStr);
      const proximasTurmas = existe ? atuais.filter(id => id !== idStr) : [...atuais, idStr];

      let proximosPelotoes = (prev.pelotoesIds || []).map(String);
      if (existe) {
        const turmaRemovida = turmas.find(t => String(t.id) === idStr);
        const idsPelotoesDaTurma = (turmaRemovida?.pelotoes || []).map(p => String(p.id));
        proximosPelotoes = proximosPelotoes.filter(pId => !idsPelotoesDaTurma.includes(pId));
      }

      const novaTurmaPrincipal = prev.turmaId === idStr
        ? (proximasTurmas[0] || '')
        : prev.turmaId;

      return {
        ...prev,
        turmaId: novaTurmaPrincipal,
        turmasIds: proximasTurmas,
        pelotoesIds: proximosPelotoes,
        pelotaoId: proximosPelotoes.includes(String(prev.pelotaoId)) ? prev.pelotaoId : (proximosPelotoes[0] || '')
      };
    });
  };

  const togglePelotaoInstrutor = (pelotaoId) => {
    const idStr = String(pelotaoId);
    setMensagemCadastroInstrutor('');
    setNovoInstrutor(prev => {
      const atuais = (prev.pelotoesIds || []).map(String);
      const existe = atuais.includes(idStr);
      const proximosPelotoes = existe ? atuais.filter(id => id !== idStr) : [...atuais, idStr];

      const turmaDoPelotao = encontrarTurmaDoPelotao(pelotaoId);
      const turmasAtuais = (prev.turmasIds || []).map(String);
      const proximasTurmas = (!existe && turmaDoPelotao)
        ? Array.from(new Set([...turmasAtuais, String(turmaDoPelotao.id)]))
        : turmasAtuais;

      const pelotaoPrincipal = prev.pelotaoId && proximosPelotoes.includes(String(prev.pelotaoId))
        ? prev.pelotaoId
        : (proximosPelotoes[0] || '');

      return {
        ...prev,
        turmasIds: proximasTurmas,
        pelotoesIds: proximosPelotoes,
        pelotaoId: pelotaoPrincipal
      };
    });
  };

  const handleCadastrarInstrutor = async (e) => {
    e.preventDefault();
    try {
      const turmaIdNum = novoInstrutor.turmaId ? parseInt(novoInstrutor.turmaId, 10) : null;
      const idsPelotoesSelecionados = Array.from(
        new Set([
          ...(novoInstrutor.pelotoesIds || []).map(id => parseInt(id, 10)).filter(n => !Number.isNaN(n)),
          ...(novoInstrutor.pelotaoId ? [parseInt(novoInstrutor.pelotaoId, 10)] : [])
        ])
      );
      const pelotaoPrincipalNum = novoInstrutor.pelotaoId
        ? parseInt(novoInstrutor.pelotaoId, 10)
        : (idsPelotoesSelecionados[0] ?? null);

      const turmasDosPelotoes = turmas
        .filter(t => (t.pelotoes || []).some(p => idsPelotoesSelecionados.includes(Number(p.id))))
        .map(t => Number(t.id));

      const turmasMarcadas = (novoInstrutor.turmasIds || [])
        .map(id => parseInt(id, 10))
        .filter(n => !Number.isNaN(n));

      const turmasVinculadasIds = Array.from(
        new Set([
          ...(turmaIdNum ? [turmaIdNum] : []),
          ...turmasMarcadas,
          ...turmasDosPelotoes
        ])
      );

      if (turmasVinculadasIds.length === 0 || !pelotaoPrincipalNum) {
        setMensagemCadastroInstrutor('Erro: Selecione pelo menos uma Turma e um Pelotão do instrutor.');
        return;
      }

      const { pelotoesIds, turmasIds, ...camposInstrutor } = novoInstrutor;
      const payload = {
        ...camposInstrutor,
        turmaId: turmaIdNum || turmasVinculadasIds[0],
        pelotaoId: pelotaoPrincipalNum,
        turmas: turmasVinculadasIds.map(id => ({ id })),
        pelotoes: idsPelotoesSelecionados.map(id => ({ id })),
        papel: 'INSTRUTOR'
      };

      await api.post('/instrutores', payload);
      setMensagemCadastroInstrutor('Instrutor cadastrado com sucesso!');
      setNovoInstrutor(estadoInicialInstrutor);
      setPelotoesTurmaSelecionadaInstrutor([]);
      carregarInstrutores();
    } catch (error) {
      setMensagemCadastroInstrutor(error.response?.data?.message || 'Erro ao cadastrar instrutor.');
    }
  };

  const carregarVinculosDoInstrutorSelecionado = async (instrutorId) => {
    if (!instrutorId) {
      setVinculosAtuaisInstrutor({ turmas: [], pelotoes: [] });
      return;
    }
    setCarregandoVinculosExistentes(true);
    try {
      const res = await api.get(`/instrutores/${instrutorId}/vinculos`);
      setVinculosAtuaisInstrutor({
        turmas: Array.isArray(res.data?.turmas) ? res.data.turmas : [],
        pelotoes: Array.isArray(res.data?.pelotoes) ? res.data.pelotoes : []
      });
    } catch {
      const instObj = listaInstrutores.find(i => String(i.id) === String(instrutorId));
      setVinculosAtuaisInstrutor({
        turmas: Array.isArray(instObj?.turmas) ? instObj.turmas : [],
        pelotoes: Array.isArray(instObj?.pelotoes) ? instObj.pelotoes : []
      });
    } finally {
      setCarregandoVinculosExistentes(false);
    }
  };

  const handleSelecionarInstrutorParaVinculo = (instrutorId) => {
    setMensagemVinculoInstrutor('');
    setDadosVinculoInstrutor(prev => ({
      ...prev,
      instrutorId
    }));
    carregarVinculosDoInstrutorSelecionado(instrutorId);
  };

  const handleSelecionarTurmaParaVinculo = (turmaId) => {
    setMensagemVinculoInstrutor('');
    const turmaSelecionada = turmas.find(t => String(t.id) === String(turmaId));
    const pelotoesDaTurma = turmaSelecionada?.pelotoes || [];
    setPelotoesTurmaVinculo(pelotoesDaTurma);

    const pelotoesJaVinculadosNessaTurma = pelotoesDaTurma
      .filter(p => vinculosAtuaisInstrutor.pelotoes.some(vp => String(vp.id) === String(p.id)))
      .map(p => String(p.id));

    setDadosVinculoInstrutor(prev => ({
      ...prev,
      turmaId,
      pelotoesIds: pelotoesJaVinculadosNessaTurma
    }));
  };

  const togglePelotaoParaVinculoExistente = (pelotaoId) => {
    const idStr = String(pelotaoId);
    setMensagemVinculoInstrutor('');
    setDadosVinculoInstrutor(prev => {
      const atuais = (prev.pelotoesIds || []).map(String);
      const existe = atuais.includes(idStr);
      const proximos = existe ? atuais.filter(id => id !== idStr) : [...atuais, idStr];
      return { ...prev, pelotoesIds: proximos };
    });
  };

  const handleAdicionarTurmaAoInstrutor = async (e) => {
    e.preventDefault();
    const { instrutorId, turmaId, pelotoesIds } = dadosVinculoInstrutor;

    if (!instrutorId) {
      setMensagemVinculoInstrutor('Erro: Selecione um instrutor.');
      return;
    }
    if (!turmaId) {
      setMensagemVinculoInstrutor('Erro: Selecione a nova turma.');
      return;
    }

    const instrutorExistente = listaInstrutores.find(i => String(i.id) === String(instrutorId));
    if (!instrutorExistente) {
      setMensagemVinculoInstrutor('Erro: Dados do instrutor não encontrados.');
      return;
    }

    setSalvandoVinculoInstrutor(true);
    setMensagemVinculoInstrutor('');

    try {
      const turmaNovaNum = parseInt(turmaId, 10);
      const novosPelotoesNum = (pelotoesIds || [])
        .map(id => parseInt(id, 10))
        .filter(n => !Number.isNaN(n));

      const turmasAntigas = [
        ...(instrutorExistente.turmas || []).map(t => Number(t.id)),
        ...(vinculosAtuaisInstrutor.turmas || []).map(t => Number(t.id)),
        ...(instrutorExistente.turmaId ? [Number(instrutorExistente.turmaId)] : [])
      ].filter(n => !Number.isNaN(n));

      const pelotoesAntigos = [
        ...(instrutorExistente.pelotoes || []).map(p => Number(p.id)),
        ...(vinculosAtuaisInstrutor.pelotoes || []).map(p => Number(p.id)),
        ...(instrutorExistente.pelotaoId ? [Number(instrutorExistente.pelotaoId)] : [])
      ].filter(n => !Number.isNaN(n));

      const turmasAtualizadas = Array.from(
        new Set([...turmasAntigas, turmaNovaNum])
      );

      const pelotoesAtualizados = Array.from(
        new Set([...pelotoesAntigos, ...novosPelotoesNum])
      );

      const payload = {
        id: instrutorExistente.id,
        nome: instrutorExistente.nome,
        matricula: instrutorExistente.matricula,
        nomeGuerra: instrutorExistente.nomeGuerra,
        email: instrutorExistente.email,
        telefone: instrutorExistente.telefone,
        situacao: instrutorExistente.situacao || 'ATIVO',
        turmaId: instrutorExistente.turmaId || turmaNovaNum,
        pelotaoId: instrutorExistente.pelotaoId || pelotoesAtualizados[0] || null,
        turmas: turmasAtualizadas.map(id => ({ id })),
        pelotoes: pelotoesAtualizados.map(id => ({ id })),
        papel: 'INSTRUTOR'
      };

      await api.put(`/instrutores/${instrutorExistente.id}`, payload);
      setMensagemVinculoInstrutor('Nova turma e pelotão(ões) vinculados ao instrutor com sucesso!');
      carregarInstrutores();
      await carregarVinculosDoInstrutorSelecionado(instrutorExistente.id);
    } catch (error) {
      setMensagemVinculoInstrutor(error.response?.data?.message || 'Erro ao vincular nova turma ao instrutor.');
    } finally {
      setSalvandoVinculoInstrutor(false);
    }
  };

  const handleInputTurmaChange = (e) => { setNovaTurma({ ...novaTurma, [e.target.name]: e.target.value }); };
  const handleCadastrarTurma = async (e) => {
    e.preventDefault();
    try {
      await api.post('/turmas', novaTurma);
      setMensagemCadastroTurma('Turma cadastrada!');
      setNovaTurma({ nome: '', ano: '1', curso: '', nivelHierarquico: '' });
      carregarTurmas();
    } catch (error) {
      setMensagemCadastroTurma(error.response?.data?.message || 'Erro ao cadastrar turma.');
    }
  };

  const handleInputPelotaoChange = (e) => { setNovoPelotao({ ...novoPelotao, [e.target.name]: e.target.value }); };
  const handleCadastrarPelotao = async (e) => {
    e.preventDefault();
    try {
      await api.post('/pelotoes', { nome: novoPelotao.nome, turmaId: parseInt(novoPelotao.turmaId, 10) });
      setMensagemCadastroPelotao('Pelotão cadastrado!');
      setNovoPelotao({ nome: '', turmaId: '' });
      carregarTurmas();
    } catch (error) {
      setMensagemCadastroPelotao(error.response?.data?.message || 'Erro ao cadastrar pelotão.');
    }
  };

  const handleInputSemestreChange = (e) => { setNovoSemestre({ ...novoSemestre, [e.target.name]: e.target.name === 'ativo' ? e.target.value === 'true' : e.target.value }); };
  const handleCadastrarSemestre = async (e) => {
    e.preventDefault();
    try {
      await api.post('/semestres', { nome: novoSemestre.nome, dataInicio: formatarDataParaJava(novoSemestre.dataInicio), dataFim: formatarDataParaJava(novoSemestre.dataFim), ativo: novoSemestre.ativo });
      setMensagemCadastroSemestre('Semestre cadastrado!');
      setNovoSemestre({ nome: '', dataInicio: '', dataFim: '', ativo: true });
      carregarSemestres();
    } catch (error) {
      setMensagemCadastroSemestre(error.response?.data?.message || 'Erro ao cadastrar semestre.');
    }
  };

  const handleInputMateriaChange = (e) => {
    const { name, value } = e.target;
    setMensagemCadastroMateria('');
    if (name === 'turmaId') {
      setNovaMateria(prev => ({ ...prev, turmaId: value, pelotaoIds: [] }));
      return;
    }
    setNovaMateria(prev => ({ ...prev, [name]: value }));
  };

  const togglePelotaoMateria = (pelotaoId) => {
    const idStr = String(pelotaoId);
    setMensagemCadastroMateria('');
    setNovaMateria(prev => {
      const atuais = (prev.pelotaoIds || []).map(String);
      const existe = atuais.includes(idStr);
      const proximos = existe ? atuais.filter(id => id !== idStr) : [...atuais, idStr];
      return { ...prev, pelotaoIds: proximos };
    });
  };

  const handleCadastrarMateria = async (e) => {
    e.preventDefault();
    try {
      const pelotaoIdsNum = (novaMateria.pelotaoIds || [])
        .map(id => parseInt(id, 10))
        .filter(n => !Number.isNaN(n));

      await api.post('/materias', {
        nome: novaMateria.nome,
        cargaHorariaTotal: novaMateria.cargaHorariaTotal ? parseInt(novaMateria.cargaHorariaTotal, 10) : 0,
        semestreId: parseInt(novaMateria.semestreId, 10),
        instrutorId: novaMateria.instrutorId ? parseInt(novaMateria.instrutorId, 10) : null,
        pelotaoIds: pelotaoIdsNum
      });
      setMensagemCadastroMateria('Matéria cadastrada!');
      setNovaMateria(estadoInicialMateria);
    } catch (error) {
      setMensagemCadastroMateria(error.response?.data?.message || 'Erro ao cadastrar matéria.');
    }
  };

  const abrirAba = (aba) => setFormularioAtivo(formularioAtivo === aba ? null : aba);

  const turmasVinculadasResumo = turmas.filter(t =>
    (novoInstrutor.turmasIds || []).some(id => String(id) === String(t.id))
  );

  const pelotoesDisponiveisMateria = (() => {
    if (novaMateria.turmaId) {
      const turmaSel = turmas.find(t => String(t.id) === String(novaMateria.turmaId));
      return turmaSel?.pelotoes || [];
    }
    return turmas.flatMap(t => t.pelotoes || []);
  })();

  return (
    <div className="painel-apm" style={{ minHeight: '100vh', backgroundColor: cores.bgDark, color: cores.texto, fontFamily: 'sans-serif' }}>
      <style>{`
        .painel-apm * { box-sizing: border-box; }
        .painel-apm button, .painel-apm input, .painel-apm select { font-family: inherit; }
        .painel-apm button:focus-visible, .painel-apm input:focus-visible, .painel-apm select:focus-visible { outline: 2px solid ${cores.ouro}; outline-offset: 2px; }
        .painel-apm .acao-rapida { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 18px 12px; background-color: ${cores.painelAlt}; border: 1px solid ${cores.borda}; border-radius: 8px; color: ${cores.texto}; font-weight: bold; font-size: 14px; cursor: pointer; text-align: center; transition: transform 0.15s ease, background-color 0.15s ease; }
        .painel-apm .acao-rapida:hover { transform: translateY(-2px); background-color: #17335a; }
        .painel-apm .tab-btn { border: 1px solid ${cores.borda}; background-color: ${cores.painelAlt}; color: ${cores.textoMuted}; padding: 10px 16px; border-radius: 6px 6px 0 0; font-weight: bold; cursor: pointer; font-size: 14px; white-space: nowrap; }
        .painel-apm .tab-btn[aria-selected="true"] { background-color: ${cores.painel}; color: ${cores.ouro}; border-bottom: 2px solid ${cores.ouro}; }
        .painel-main { max-width: 1300px; margin: 0 auto; padding: 28px 20px 60px; display: flex; flex-direction: column; gap: 24px; }
        .grid-columns { display: grid; grid-template-columns: minmax(320px, 460px) 1fr; gap: 24px; align-items: start; }
        .acoes-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; margin-top: 16px; }
        .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
        .coordenacao-card { padding: 24px; background-color: ${cores.painel}; border: 1px solid ${cores.ouroEscuro}; border-radius: 10px; display: flex; flex-direction: column; justify-content: space-between; gap: 16px; }
        @media (max-width: 860px) { .grid-columns { grid-template-columns: 1fr; } }
      `}</style>

      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', padding: '14px 24px', backgroundImage: `linear-gradient(rgba(10, 30, 56, 0.88), rgba(10, 30, 56, 0.94)), url(${bgCadetes})`, backgroundSize: 'cover', backgroundPosition: 'center 25%', backgroundColor: cores.painel, borderBottom: `1px solid ${cores.borda}`, position: 'sticky', top: 0, zIndex: 10, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <img src={brasaoApm} alt="Brasão da Academia" style={{ width: '46px', height: 'auto' }} />
          <div>
            <h1 style={{ margin: 0, fontSize: '18px', color: cores.texto }}>Sistema de Pontuação Acadêmica</h1>
            <p style={{ margin: 0, fontSize: '11px', color: cores.textoMuted, textTransform: 'uppercase', letterSpacing: '1px' }}>Academia de Polícia Militar — Bahia</p>
          </div>
        </div>

        {usuario && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{usuario.nomeGuerra || usuario.nome}</div>
              <div style={{ fontSize: '12px', color: cores.textoMuted }}>{(usuario.papel || usuario.role)} · Mat. {usuario.matricula}</div>
            </div>
            <button onClick={handleLogout} aria-label="Sair" style={{ padding: '8px 14px', backgroundColor: 'transparent', border: `1px solid ${cores.vermelho}`, color: cores.vermelhoClaro, borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}>Sair</button>
          </div>
        )}
      </header>

      {erroCarregamento && (
        <div style={{ maxWidth: '1300px', margin: '20px auto 0', padding: '0 20px', color: cores.vermelhoClaro }}>
          {statusDaTela}
        </div>
      )}

      {usuario && (
        <main className="painel-main">
          <div className="grid-columns">
            <section aria-labelledby="meus-dados-heading" style={{ padding: '24px', backgroundColor: cores.painel, border: `1px solid ${cores.borda}`, borderRadius: '10px' }}>
              <h2 id="meus-dados-heading" style={{ borderBottom: `2px solid ${cores.ouro}`, paddingBottom: '10px', marginTop: 0, marginBottom: '15px', fontSize: '16px', color: cores.ouro }}>Meus Dados</h2>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '15px' }}>
                <tbody>
                  {[
                    ['Nome', usuario.nome], ['Matrícula', usuario.matricula], ['Nome de Guerra', usuario.nomeGuerra],
                    ['Papel', usuario.papel || usuario.role], ['Turma (ID)', usuario.turmaId || '-'], ['Situação', usuario.situacao || '-'],
                  ].map(([rotulo, valor]) => (
                    <tr key={rotulo} style={{ borderBottom: `1px solid ${cores.borda}` }}>
                      <td style={{ padding: '11px 0', fontWeight: 'bold', color: cores.textoMuted }}>{rotulo}:</td>
                      <td style={{ padding: '11px 0', textAlign: 'right' }}>{valor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {isInstrutor && (
              <section aria-labelledby="coordenacao-heading" className="coordenacao-card">
                <div>
                  <h2 id="coordenacao-heading" style={{ borderBottom: `2px solid ${cores.ouro}`, paddingBottom: '10px', marginTop: 0, marginBottom: '14px', fontSize: '16px', color: cores.ouro }}>
                    🗓️ Coordenação
                  </h2>
                  <p style={{ margin: 0, fontSize: '14px', color: cores.textoMuted, lineHeight: 1.5 }}>
                    {isAdmin
                      ? 'Visualize as aulas disponíveis, abra novas janelas de instrução e acompanhe o Quadro de Trabalho Semanal (QTS).'
                      : 'Consulte as aulas disponíveis para assumir com suas matérias e acompanhe seus horários no Quadro de Trabalho Semanal (QTS).'}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => navigate('/coordenacao')}
                    style={{ width: '100%', padding: '12px 18px', background: `linear-gradient(180deg, ${cores.ouro} 0%, ${cores.ouroEscuro} 100%)`, color: cores.bgDark, border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}
                  >
                    Acessar Coordenação →
                  </button>
                </div>
              </section>
            )}
          </div>

          {isAdmin && (
            <section aria-labelledby="admin-heading" style={{ padding: '24px', backgroundColor: cores.painel, border: `1px solid ${cores.borda}`, borderRadius: '10px' }}>
              <h2 id="admin-heading" style={{ borderBottom: `2px solid ${cores.ouro}`, paddingBottom: '10px', marginTop: 0, marginBottom: '15px', fontSize: '16px', color: cores.ouro }}>Administração Geral</h2>

              <div className="acoes-grid">
                <AcaoRapida icon="📋" label="Ver Todos os Usuários" onClick={() => navigate('/usuarios')} color={cores.roxo} />
                <AcaoRapida icon="🔎" label="Acompanhar Ciclos e Atribuições" onClick={() => navigate('/acompanhar-ciclo')} color={cores.laranja} />
              </div>

              <nav aria-label="Cadastros administrativos" style={{ display: 'flex', gap: '4px', marginTop: '28px', borderBottom: `1px solid ${cores.borda}`, overflowX: 'auto' }}>
                <button role="tab" aria-selected={formularioAtivo === 'usuario'} className="tab-btn" onClick={() => abrirAba('usuario')}>+ Novo Usuário</button>
                <button role="tab" aria-selected={formularioAtivo === 'instrutor'} className="tab-btn" onClick={() => abrirAba('instrutor')}>+ Novo Instrutor</button>
                <button role="tab" aria-selected={formularioAtivo === 'vincular-instrutor'} className="tab-btn" onClick={() => abrirAba('vincular-instrutor')}>+ Vincular Turma/Pelotão</button>
                <button role="tab" aria-selected={formularioAtivo === 'turma'} className="tab-btn" onClick={() => abrirAba('turma')}>+ Nova Turma</button>
                <button role="tab" aria-selected={formularioAtivo === 'pelotao'} className="tab-btn" onClick={() => abrirAba('pelotao')}>+ Novo Pelotão</button>
                <button role="tab" aria-selected={formularioAtivo === 'semestre'} className="tab-btn" onClick={() => abrirAba('semestre')}>+ Novo Semestre</button>
                <button role="tab" aria-selected={formularioAtivo === 'materia'} className="tab-btn" onClick={() => abrirAba('materia')}>+ Nova Matéria</button>
              </nav>

              <div role="tabpanel" style={{ padding: '20px', backgroundColor: cores.painelAlt, border: `1px solid ${cores.borda}`, borderTop: 'none', borderRadius: '0 0 8px 8px', display: formularioAtivo ? 'block' : 'none' }}>
                {formularioAtivo === 'usuario' && (
                  <form onSubmit={handleCadastrarUsuario} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="form-grid">
                      <Campo label="Nome Completo" htmlFor="u-nome"><input id="u-nome" type="text" name="nome" value={novoUsuario.nome} onChange={handleInputUsuarioChange} required style={inputStyle} /></Campo>
                      <Campo label="Matrícula" htmlFor="u-matricula"><input id="u-matricula" type="text" name="matricula" value={novoUsuario.matricula} onChange={handleInputUsuarioChange} required style={inputStyle} /></Campo>
                      <Campo label="Nome de Guerra" htmlFor="u-guerra"><input id="u-guerra" type="text" name="nomeGuerra" value={novoUsuario.nomeGuerra} onChange={handleInputUsuarioChange} required style={inputStyle} /></Campo>
                      <Campo label="E-mail" htmlFor="u-email"><input id="u-email" type="email" name="email" value={novoUsuario.email} onChange={handleInputUsuarioChange} required style={inputStyle} /></Campo>
                      <Campo label="Telefone" htmlFor="u-telefone"><input id="u-telefone" type="text" name="telefone" value={novoUsuario.telefone} onChange={handleInputUsuarioChange} required style={inputStyle} /></Campo>
                      <Campo label="Senha Provisória" htmlFor="u-senha"><input id="u-senha" type="password" name="senha" value={novoUsuario.senha} onChange={handleInputUsuarioChange} required style={inputStyle} /></Campo>
                      <Campo label={exigePelotaoUsuario ? 'Turma' : 'Turma (Opcional)'} htmlFor="u-turma">
                        <select id="u-turma" name="turmaId" value={novoUsuario.turmaId} onChange={handleInputUsuarioChange} required={exigePelotaoUsuario} style={inputStyle}>
                          <option value="">{exigePelotaoUsuario ? 'Selecione a Turma...' : 'Nenhuma / Opcional'}</option>
                          {turmas.map(turma => <option key={turma.id} value={turma.id}>{turma.nome}</option>)}
                        </select>
                      </Campo>
                      <Campo label={exigePelotaoUsuario ? 'Pelotão' : 'Pelotão (Não necessário)'} htmlFor="u-pelotao">
                        <select
                          id="u-pelotao"
                          name="pelotaoId"
                          value={novoUsuario.pelotaoId}
                          onChange={handleInputUsuarioChange}
                          required={exigePelotaoUsuario}
                          disabled={!exigePelotaoUsuario}
                          style={{
                            ...inputStyle,
                            opacity: exigePelotaoUsuario ? 1 : 0.6,
                            cursor: exigePelotaoUsuario ? 'pointer' : 'not-allowed'
                          }}
                        >
                          <option value="">
                            {exigePelotaoUsuario ? 'Selecione o Pelotão...' : 'Não obrigatório para este papel'}
                          </option>
                          {pelotoesTurmaSelecionada.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                        </select>
                      </Campo>
                      <Campo label="Papel" htmlFor="u-papel">
                        <select id="u-papel" name="papel" value={novoUsuario.papel} onChange={handleInputUsuarioChange} style={inputStyle}>
                          <option value="ALUNO">ALUNO</option>
                          <option value="COORDENADOR">COORDENADOR</option>
                          <option value="GESTOR">GESTOR</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </Campo>
                    </div>
                    <button type="submit" style={submitButtonStyle}>Salvar Usuário</button>
                    {mensagemCadastroUsuario && <div role="status" style={getFeedbackStyle(mensagemCadastroUsuario)}>{mensagemCadastroUsuario}</div>}
                  </form>
                )}

                {formularioAtivo === 'instrutor' && (
                  <form onSubmit={handleCadastrarInstrutor} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="form-grid">
                      <Campo label="Nome Completo" htmlFor="i-nome"><input id="i-nome" type="text" name="nome" value={novoInstrutor.nome} onChange={handleInputInstrutorChange} required style={inputStyle} /></Campo>
                      <Campo label="Matrícula" htmlFor="i-matricula"><input id="i-matricula" type="text" name="matricula" value={novoInstrutor.matricula} onChange={handleInputInstrutorChange} required style={inputStyle} /></Campo>
                      <Campo label="Nome de Guerra" htmlFor="i-guerra"><input id="i-guerra" type="text" name="nomeGuerra" value={novoInstrutor.nomeGuerra} onChange={handleInputInstrutorChange} required style={inputStyle} /></Campo>
                      <Campo label="E-mail" htmlFor="i-email"><input id="i-email" type="email" name="email" value={novoInstrutor.email} onChange={handleInputInstrutorChange} required style={inputStyle} /></Campo>
                      <Campo label="Telefone" htmlFor="i-telefone"><input id="i-telefone" type="text" name="telefone" value={novoInstrutor.telefone} onChange={handleInputInstrutorChange} required style={inputStyle} /></Campo>
                      <Campo label="Senha Provisória" htmlFor="i-senha"><input id="i-senha" type="password" name="senha" value={novoInstrutor.senha} onChange={handleInputInstrutorChange} required style={inputStyle} /></Campo>
                      <Campo label="Turma em Foco (para ver pelotões)" htmlFor="i-turma">
                        <select id="i-turma" name="turmaId" value={novoInstrutor.turmaId} onChange={handleInputInstrutorChange} required style={inputStyle}>
                          <option value="" disabled>Selecione a Turma...</option>
                          {turmas.map(turma => <option key={turma.id} value={turma.id}>{turma.nome}</option>)}
                        </select>
                      </Campo>
                      <Campo label="Pelotão Principal" htmlFor="i-pelotao">
                        <select id="i-pelotao" name="pelotaoId" value={novoInstrutor.pelotaoId} onChange={handleInputInstrutorChange} required style={inputStyle}>
                          <option value="" disabled>Selecione o Pelotão...</option>
                          {pelotoesTurmaSelecionadaInstrutor.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                        </select>
                      </Campo>
                    </div>

                    {turmas.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <span style={{ fontSize: '13px', color: cores.textoMuted, fontWeight: 'bold' }}>
                          Turmas Vinculadas ao Instrutor (mantém todas as turmas selecionadas):
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                          {turmas.map(t => {
                            const marcada = (novoInstrutor.turmasIds || []).some(id => String(id) === String(t.id));
                            return (
                              <label
                                key={t.id}
                                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer', padding: '6px 10px', borderRadius: '5px', backgroundColor: cores.bgDark, border: `1px solid ${marcada ? cores.ouro : cores.borda}` }}
                              >
                                <input
                                  type="checkbox"
                                  checked={marcada}
                                  onChange={() => toggleTurmaInstrutor(t.id)}
                                />
                                <span>{t.nome}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {pelotoesTurmaSelecionadaInstrutor.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <span style={{ fontSize: '13px', color: cores.textoMuted, fontWeight: 'bold' }}>
                          Pelotões da Turma Selecionada (acumula com pelotões já marcados em outras turmas):
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                          {pelotoesTurmaSelecionadaInstrutor.map(p => {
                            const marcado = (novoInstrutor.pelotoesIds || []).some(id => String(id) === String(p.id));
                            return (
                              <label
                                key={p.id}
                                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer', padding: '6px 10px', borderRadius: '5px', backgroundColor: cores.bgDark, border: `1px solid ${marcado ? cores.ouro : cores.borda}` }}
                              >
                                <input
                                  type="checkbox"
                                  checked={marcado}
                                  onChange={() => togglePelotaoInstrutor(p.id)}
                                />
                                <span>{p.nome}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {(turmasVinculadasResumo.length > 0 || (novoInstrutor.pelotoesIds || []).length > 0) && (
                      <div style={{ fontSize: '12px', color: cores.textoMuted, backgroundColor: cores.bgDark, padding: '8px 12px', borderRadius: '5px', border: `1px solid ${cores.borda}` }}>
                        <strong>Turmas selecionadas:</strong> {turmasVinculadasResumo.map(t => t.nome).join(', ') || 'Nenhuma'} · <strong>Pelotões marcados:</strong> {(novoInstrutor.pelotoesIds || []).length}
                      </div>
                    )}

                    <button type="submit" style={submitButtonStyle}>Salvar Instrutor</button>
                    {mensagemCadastroInstrutor && <div role="status" style={getFeedbackStyle(mensagemCadastroInstrutor)}>{mensagemCadastroInstrutor}</div>}
                  </form>
                )}

                {formularioAtivo === 'vincular-instrutor' && (
                  <form onSubmit={handleAdicionarTurmaAoInstrutor} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="form-grid">
                      <Campo label="Instrutor Existente" htmlFor="v-instrutor">
                        <select
                          id="v-instrutor"
                          value={dadosVinculoInstrutor.instrutorId}
                          onChange={(e) => handleSelecionarInstrutorParaVinculo(e.target.value)}
                          required
                          style={inputStyle}
                        >
                          <option value="" disabled>Selecione o Instrutor...</option>
                          {listaInstrutores.map(inst => (
                            <option key={inst.id} value={inst.id}>
                              {inst.nomeGuerra || inst.nome} (Mat. {inst.matricula})
                            </option>
                          ))}
                        </select>
                      </Campo>

                      <Campo label="Nova Turma para Vincular" htmlFor="v-turma">
                        <select
                          id="v-turma"
                          value={dadosVinculoInstrutor.turmaId}
                          onChange={(e) => handleSelecionarTurmaParaVinculo(e.target.value)}
                          disabled={!dadosVinculoInstrutor.instrutorId}
                          required
                          style={{
                            ...inputStyle,
                            opacity: dadosVinculoInstrutor.instrutorId ? 1 : 0.6,
                            cursor: dadosVinculoInstrutor.instrutorId ? 'pointer' : 'not-allowed'
                          }}
                        >
                          <option value="" disabled>
                            {dadosVinculoInstrutor.instrutorId ? 'Selecione a Turma...' : 'Escolha o instrutor antes'}
                          </option>
                          {turmas.map(turma => (
                            <option key={turma.id} value={turma.id}>{turma.nome}</option>
                          ))}
                        </select>
                      </Campo>
                    </div>

                    {dadosVinculoInstrutor.instrutorId && (
                      <div style={{ fontSize: '12px', color: cores.textoMuted, backgroundColor: cores.bgDark, padding: '10px 12px', borderRadius: '5px', border: `1px solid ${cores.borda}` }}>
                        {carregandoVinculosExistentes ? (
                          <span>Carregando vínculos atuais do instrutor...</span>
                        ) : (
                          <>
                            <div>
                              <strong>Turmas já vinculadas:</strong>{' '}
                              {vinculosAtuaisInstrutor.turmas.length > 0
                                ? vinculosAtuaisInstrutor.turmas.map(t => t.nome).join(', ')
                                : 'Nenhuma'}
                            </div>
                            <div style={{ marginTop: '4px' }}>
                              <strong>Pelotões já vinculados:</strong>{' '}
                              {vinculosAtuaisInstrutor.pelotoes.length > 0
                                ? vinculosAtuaisInstrutor.pelotoes.map(p => p.nome).join(', ')
                                : 'Nenhum'}
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {pelotoesTurmaVinculo.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <span style={{ fontSize: '13px', color: cores.textoMuted, fontWeight: 'bold' }}>
                          Selecione os Pelotões desta Turma (mantém os pelotões antigos das outras turmas):
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                          {pelotoesTurmaVinculo.map(p => {
                            const marcado = (dadosVinculoInstrutor.pelotoesIds || []).some(id => String(id) === String(p.id));
                            return (
                              <label
                                key={p.id}
                                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer', padding: '6px 10px', borderRadius: '5px', backgroundColor: cores.bgDark, border: `1px solid ${marcado ? cores.ouro : cores.borda}` }}
                              >
                                <input
                                  type="checkbox"
                                  checked={marcado}
                                  onChange={() => togglePelotaoParaVinculoExistente(p.id)}
                                />
                                <span>{p.nome}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <button type="submit" disabled={salvandoVinculoInstrutor} style={submitButtonStyle}>
                      {salvandoVinculoInstrutor ? 'Salvando...' : 'Adicionar Turma ao Instrutor'}
                    </button>
                    {mensagemVinculoInstrutor && <div role="status" style={getFeedbackStyle(mensagemVinculoInstrutor)}>{mensagemVinculoInstrutor}</div>}
                  </form>
                )}

                {formularioAtivo === 'materia' && (
                  <form onSubmit={handleCadastrarMateria} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="form-grid">
                      <Campo label="Nome da Matéria" htmlFor="m-nome"><input id="m-nome" type="text" name="nome" value={novaMateria.nome} onChange={handleInputMateriaChange} required style={inputStyle} /></Campo>
                      <Campo label="Carga Horária Total" htmlFor="m-carga"><input id="m-carga" type="number" name="cargaHorariaTotal" value={novaMateria.cargaHorariaTotal} onChange={handleInputMateriaChange} required style={inputStyle} /></Campo>
                      <Campo label="Semestre Vinculado" htmlFor="m-semestre">
                        <select id="m-semestre" name="semestreId" value={novaMateria.semestreId} onChange={handleInputMateriaChange} required style={inputStyle}>
                          <option value="" disabled>Selecione o Semestre...</option>
                          {listaSemestres.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
                        </select>
                      </Campo>
                      <Campo label="Instrutor Principal" htmlFor="m-instrutor">
                        <select id="m-instrutor" name="instrutorId" value={novaMateria.instrutorId} onChange={handleInputMateriaChange} required style={inputStyle}>
                          <option value="" disabled>Selecione o Instrutor...</option>
                          {listaInstrutores.map(i => <option key={i.id} value={i.id}>{i.nomeGuerra || i.nome}</option>)}
                        </select>
                      </Campo>
                      <Campo label="Turma (para filtrar pelotões)" htmlFor="m-turma">
                        <select id="m-turma" name="turmaId" value={novaMateria.turmaId} onChange={handleInputMateriaChange} style={inputStyle}>
                          <option value="">Todas as Turmas...</option>
                          {turmas.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
                        </select>
                      </Campo>
                    </div>

                    {pelotoesDisponiveisMateria.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <span style={{ fontSize: '13px', color: cores.textoMuted, fontWeight: 'bold' }}>
                          Pelotões Vinculados a Esta Matéria:
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                          {pelotoesDisponiveisMateria.map(p => {
                            const marcada = (novaMateria.pelotaoIds || []).some(id => String(id) === String(p.id));
                            return (
                              <label
                                key={p.id}
                                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer', padding: '6px 10px', borderRadius: '5px', backgroundColor: cores.bgDark, border: `1px solid ${marcada ? cores.ouro : cores.borda}` }}
                              >
                                <input
                                  type="checkbox"
                                  checked={marcada}
                                  onChange={() => togglePelotaoMateria(p.id)}
                                />
                                <span>{p.nome}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <button type="submit" style={submitButtonStyle}>Salvar Matéria</button>
                    {mensagemCadastroMateria && <div role="status" style={getFeedbackStyle(mensagemCadastroMateria)}>{mensagemCadastroMateria}</div>}
                  </form>
                )}

                {formularioAtivo === 'turma' && (
                  <form onSubmit={handleCadastrarTurma} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="form-grid">
                      <Campo label="Nome da Turma" htmlFor="t-nome"><input id="t-nome" type="text" name="nome" value={novaTurma.nome} onChange={handleInputTurmaChange} required style={inputStyle} /></Campo>
                      <Campo label="Ano" htmlFor="t-ano">
                        <select id="t-ano" name="ano" value={novaTurma.ano} onChange={handleInputTurmaChange} required style={inputStyle}>
                          <option value="1">1</option><option value="2">2</option><option value="3">3</option>
                        </select>
                      </Campo>
                      <Campo label="Curso" htmlFor="t-curso"><input id="t-curso" type="text" name="curso" value={novaTurma.curso} onChange={handleInputTurmaChange} required style={inputStyle} /></Campo>
                      <Campo label="Nível Hierárquico" htmlFor="t-nivel"><input id="t-nivel" type="text" name="nivelHierarquico" value={novaTurma.nivelHierarquico} onChange={handleInputTurmaChange} required style={inputStyle} /></Campo>
                    </div>
                    <button type="submit" style={submitButtonStyle}>Salvar Turma</button>
                    {mensagemCadastroTurma && <div role="status" style={getFeedbackStyle(mensagemCadastroTurma)}>{mensagemCadastroTurma}</div>}
                  </form>
                )}

                {formularioAtivo === 'pelotao' && (
                  <form onSubmit={handleCadastrarPelotao} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="form-grid">
                      <Campo label="Nome do Pelotão" htmlFor="p-nome"><input id="p-nome" type="text" name="nome" value={novoPelotao.nome} onChange={handleInputPelotaoChange} required style={inputStyle} /></Campo>
                      <Campo label="Turma Vinculada" htmlFor="p-turma">
                        <select id="p-turma" name="turmaId" value={novoPelotao.turmaId} onChange={handleInputPelotaoChange} required style={inputStyle}>
                          <option value="" disabled>Selecione a Turma...</option>
                          {turmas.map(turma => <option key={turma.id} value={turma.id}>{turma.nome}</option>)}
                        </select>
                      </Campo>
                    </div>
                    <button type="submit" style={submitButtonStyle}>Salvar Pelotão</button>
                    {mensagemCadastroPelotao && <div role="status" style={getFeedbackStyle(mensagemCadastroPelotao)}>{mensagemCadastroPelotao}</div>}
                  </form>
                )}

                {formularioAtivo === 'semestre' && (
                  <form onSubmit={handleCadastrarSemestre} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="form-grid">
                      <Campo label="Nome (ex: 2026.1)" htmlFor="s-nome"><input id="s-nome" type="text" name="nome" value={novoSemestre.nome} onChange={handleInputSemestreChange} required style={inputStyle} /></Campo>
                      <Campo label="Data de Início" htmlFor="s-inicio"><input id="s-inicio" type="date" name="dataInicio" value={novoSemestre.dataInicio} onChange={handleInputSemestreChange} required style={inputStyle} /></Campo>
                      <Campo label="Data de Fim" htmlFor="s-fim"><input id="s-fim" type="date" name="dataFim" value={novoSemestre.dataFim} onChange={handleInputSemestreChange} required style={inputStyle} /></Campo>
                    </div>
                    <button type="submit" style={submitButtonStyle}>Salvar Semestre</button>
                    {mensagemCadastroSemestre && <div role="status" style={getFeedbackStyle(mensagemCadastroSemestre)}>{mensagemCadastroSemestre}</div>}
                  </form>
                )}
              </div>
            </section>
          )}
        </main>
      )}
    </div>
  );
}

const inputStyle = { padding: '11px', borderRadius: '5px', border: `1px solid ${cores.borda}`, backgroundColor: cores.bgDark, color: cores.texto, fontSize: '14px', width: '100%' };
const submitButtonStyle = { padding: '12px', marginTop: '4px', background: `linear-gradient(180deg, ${cores.ouro} 0%, ${cores.ouroEscuro} 100%)`, color: cores.bgDark, border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px', alignSelf: 'flex-start', minWidth: '160px' };
const getFeedbackStyle = (msg) => ({ textAlign: 'left', fontWeight: 'bold', fontSize: '14px', color: msg.toLowerCase().includes('erro') || msg.toLowerCase().includes('inválid') ? cores.vermelhoClaro : cores.verde });