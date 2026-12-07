import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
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
  textoMuted: '#9fb8d9',
  texto: '#ffffff',
  textoEscuro: '#111111'
};

export default function InstrutoresMaterias() {
  const navigate = useNavigate();
  const location = useLocation();

  const [usuario, setUsuario] = useState(null);
  const [listaInstrutores, setListaInstrutores] = useState([]);
  const [listaMaterias, setListaMaterias] = useState([]);
  const [listaSemestres, setListaSemestres] = useState([]);
  const [turmas, setTurmas] = useState([]);
  const [listaPelotoes, setListaPelotoes] = useState([]);

  const [filtroTurma, setFiltroTurma] = useState(() => location.state?.turmaId ? String(location.state.turmaId) : '');
  const [filtroPelotao, setFiltroPelotao] = useState(() => location.state?.pelotaoId ? String(location.state.pelotaoId) : '');
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    try {
      const [resInstrutores, resMaterias, resSemestres, resTurmas, resPelotoes] = await Promise.all([
        api.get('/instrutores').catch(() => ({ data: [] })),
        api.get('/materias').catch(() => ({ data: [] })),
        api.get('/semestres').catch(() => ({ data: [] })),
        api.get('/turmas').catch(() => ({ data: [] })),
        api.get('/pelotoes').catch(() => ({ data: [] }))
      ]);

      setListaInstrutores(Array.isArray(resInstrutores.data) ? resInstrutores.data : []);
      setListaMaterias(Array.isArray(resMaterias.data) ? resMaterias.data : []);
      setListaSemestres(Array.isArray(resSemestres.data) ? resSemestres.data : []);
      setTurmas(Array.isArray(resTurmas.data) ? resTurmas.data : []);
      setListaPelotoes(Array.isArray(resPelotoes.data) ? resPelotoes.data : []);
    } catch (err) {
      console.error('Erro ao carregar dados de instrutores e matérias:', err);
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
        const papel = String(dadosUser.papel || dadosUser.role || '').trim().toUpperCase();
        if (!PAPEIS_COORDENACAO.includes(papel)) {
          navigate('/painel', { replace: true });
          return;
        }
        setUsuario(dadosUser);
        carregarDados();
      })
      .catch(() => {
        const papelSalvo = String(localStorage.getItem('papel_usuario') || '').trim().toUpperCase();
        if (PAPEIS_COORDENACAO.includes(papelSalvo)) {
          setUsuario({ papel: papelSalvo });
          carregarDados();
        } else {
          navigate('/login');
        }
      });
  }, [navigate, carregarDados]);

  const pelotoesDaTurma = (() => {
    if (!filtroTurma) return listaPelotoes;
    const turmaObj = turmas.find(t => String(t.id) === String(filtroTurma));
    if (Array.isArray(turmaObj?.pelotoes) && turmaObj.pelotoes.length > 0) {
      return turmaObj.pelotoes;
    }
    return listaPelotoes.filter(p => String(p.turmaId ?? p.turma?.id) === String(filtroTurma));
  })();

  const handleTrocarTurma = (novaTurmaId) => {
    setFiltroTurma(novaTurmaId);
    setFiltroPelotao('');
  };

  const obterPelotoesDaMateriaParaInstrutor = (materia, instrutorId) => {
    const instIdStr = String(instrutorId);
    const nomes = [];

    if (Array.isArray(materia.atribuicoesPelotao) && materia.atribuicoesPelotao.length > 0) {
      materia.atribuicoesPelotao.forEach(a => {
        if (String(a.instrutorId) === instIdStr) {
          const pObj = listaPelotoes.find(p => String(p.id) === String(a.pelotaoId));
          nomes.push(a.pelotaoNome || pObj?.nome || `Pelotão ${a.pelotaoId}`);
        }
      });
    }

    if (nomes.length === 0) {
      const ehInstrutorGeral =
        String(materia.instrutorId) === instIdStr ||
        (materia.instrutor && String(materia.instrutor.id) === instIdStr);

      if (ehInstrutorGeral && Array.isArray(materia.pelotaoNomes)) {
        materia.pelotaoNomes.forEach(n => {
          if (n) nomes.push(n);
        });
      }
    }

    return Array.from(new Set(nomes));
  };

  const getMateriasDoInstrutor = (instrutorId, pelotaoIdFiltro = '') => {
    if (!instrutorId) return [];
    const instIdStr = String(instrutorId);
    const pFiltroStr = pelotaoIdFiltro ? String(pelotaoIdFiltro) : '';

    return listaMaterias.filter(m => {
      const temAtribuicoes = Array.isArray(m.atribuicoesPelotao) && m.atribuicoesPelotao.length > 0;

      if (temAtribuicoes) {
        if (pFiltroStr) {
          return m.atribuicoesPelotao.some(
            a => String(a.instrutorId) === instIdStr && String(a.pelotaoId) === pFiltroStr
          );
        }
        return m.atribuicoesPelotao.some(a => String(a.instrutorId) === instIdStr);
      }

      const ehInstrutorGeral =
        String(m.instrutorId) === instIdStr ||
        (m.instrutor && String(m.instrutor.id) === instIdStr);

      if (!ehInstrutorGeral) return false;

      if (pFiltroStr) {
        const idsPelotoesMateria = [
          ...(Array.isArray(m.pelotaoIds) ? m.pelotaoIds.map(String) : []),
          ...(Array.isArray(m.pelotoes) ? m.pelotoes.map(p => String(p?.id ?? p)) : [])
        ];
        return idsPelotoesMateria.includes(pFiltroStr);
      }

      return true;
    });
  };

  const instrutoresFiltrados = (() => {
    const resolverTurmasDoInstrutor = (inst) => {
      const mapa = new Map();

      if (inst.turmaId != null) {
        const tObj = turmas.find(t => String(t.id) === String(inst.turmaId));
        mapa.set(String(inst.turmaId), tObj?.nome || `Turma ${inst.turmaId}`);
      }
      if (inst.turma?.id != null) {
        mapa.set(String(inst.turma.id), inst.turma.nome || `Turma ${inst.turma.id}`);
      }
      if (Array.isArray(inst.turmas)) {
        inst.turmas.forEach(t => {
          if (t?.id != null) {
            const tObj = turmas.find(item => String(item.id) === String(t.id));
            mapa.set(String(t.id), t.nome || tObj?.nome || `Turma ${t.id}`);
          }
        });
      }

      const idsPelotoesInst = new Set([
        ...(inst.pelotaoId != null ? [String(inst.pelotaoId)] : []),
        ...(inst.pelotao?.id != null ? [String(inst.pelotao.id)] : []),
        ...(Array.isArray(inst.pelotoes) ? inst.pelotoes.map(p => String(p.id)) : [])
      ]);

      listaMaterias.forEach(m => {
        if (Array.isArray(m.atribuicoesPelotao)) {
          m.atribuicoesPelotao.forEach(a => {
            if (String(a.instrutorId) === String(inst.id) && a.pelotaoId != null) {
              idsPelotoesInst.add(String(a.pelotaoId));
            }
          });
        }
      });

      turmas.forEach(t => {
        const temPelotaoNaTurma = (t.pelotoes || []).some(p => idsPelotoesInst.has(String(p.id)));
        if (temPelotaoNaTurma) {
          mapa.set(String(t.id), t.nome);
        }
      });

      listaPelotoes.forEach(p => {
        if (idsPelotoesInst.has(String(p.id))) {
          const tId = p.turmaId ?? p.turma?.id;
          if (tId != null && !mapa.has(String(tId))) {
            const tObj = turmas.find(t => String(t.id) === String(tId));
            mapa.set(String(tId), tObj?.nome || p.turma?.nome || `Turma ${tId}`);
          }
        }
      });

      return Array.from(mapa.entries()).map(([id, nome]) => ({ id, nome }));
    };

    const resolverPelotoesDoInstrutor = (inst) => {
      const mapa = new Map();
      const idsPelotoesInst = [
        ...(inst.pelotaoId != null ? [String(inst.pelotaoId)] : []),
        ...(inst.pelotao?.id != null ? [String(inst.pelotao.id)] : []),
        ...(Array.isArray(inst.pelotoes) ? inst.pelotoes.map(p => String(p.id)) : [])
      ];

      listaMaterias.forEach(m => {
        if (Array.isArray(m.atribuicoesPelotao)) {
          m.atribuicoesPelotao.forEach(a => {
            if (String(a.instrutorId) === String(inst.id) && a.pelotaoId != null) {
              idsPelotoesInst.push(String(a.pelotaoId));
            }
          });
        }
      });

      idsPelotoesInst.forEach(pId => {
        const pGlobal = listaPelotoes.find(p => String(p.id) === pId);
        let nomePelotao = pGlobal?.nome;
        let turmaIdPelotao = pGlobal?.turmaId ?? pGlobal?.turma?.id;

        if (!nomePelotao) {
          for (const t of turmas) {
            const achado = (t.pelotoes || []).find(p => String(p.id) === pId);
            if (achado) {
              nomePelotao = achado.nome;
              turmaIdPelotao = t.id;
              break;
            }
          }
        }

        mapa.set(pId, {
          id: pId,
          nome: nomePelotao || `Pelotão ${pId}`,
          turmaId: turmaIdPelotao != null ? String(turmaIdPelotao) : null
        });
      });

      return Array.from(mapa.values());
    };

    const termo = busca.trim().toLowerCase();

    return listaInstrutores
      .map(inst => {
        const turmasInst = resolverTurmasDoInstrutor(inst);
        const pelotoesInst = resolverPelotoesDoInstrutor(inst);
        const materiasInst = getMateriasDoInstrutor(inst.id, filtroPelotao).map(mat => {
          const semId = mat.semestreId ?? mat.semestre?.id;
          const semObj = listaSemestres.find(s => String(s.id) === String(semId));
          const cargaTotal = Number(mat.cargaHorariaTotal ?? 0);
          const cargaMinistrada = Number(mat.cargaHorariaMinistrada ?? 0);
          const cargaRestante = Math.max(0, cargaTotal - cargaMinistrada);
          const pelotoesDaMateria = obterPelotoesDaMateriaParaInstrutor(mat, inst.id);
          return {
            ...mat,
            semestreNome: mat.semestre?.nome || mat.semestreNome || semObj?.nome || '-',
            pelotoesDaMateria,
            cargaTotal,
            cargaMinistrada,
            cargaRestante
          };
        });

        return {
          ...inst,
          turmasVinculadas: turmasInst,
          pelotoesVinculados: pelotoesInst,
          materiasVinculadas: materiasInst
        };
      })
      .filter(inst => {
        if (filtroTurma) {
          const pertenceATurma = inst.turmasVinculadas.some(t => String(t.id) === String(filtroTurma));
          if (!pertenceATurma) return false;
        }
        if (filtroPelotao) {
          const pertenceAoPelotao = inst.pelotoesVinculados.some(p => String(p.id) === String(filtroPelotao));
          if (!pertenceAoPelotao) return false;
        }
        if (termo) {
          const alvo = [
            inst.nome,
            inst.nomeGuerra,
            inst.matricula,
            inst.email,
            inst.telefone,
            ...inst.turmasVinculadas.map(t => t.nome),
            ...inst.pelotoesVinculados.map(p => p.nome),
            ...inst.materiasVinculadas.map(m => m.nome)
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!alvo.includes(termo)) return false;
        }
        return true;
      });
  })();

  const totalMateriasExibidas = instrutoresFiltrados.reduce(
    (acc, inst) => acc + inst.materiasVinculadas.length,
    0
  );

  return (
    <div style={{ minHeight: '100vh', backgroundColor: cores.bgDark, color: cores.texto, fontFamily: 'sans-serif' }}>
      <style>{`
        .inst-mat-main { max-width: 1320px; margin: 0 auto; padding: 24px 18px 60px; display: flex; flex-direction: column; gap: 20px; }
        .inst-mat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 14px; }
        .inst-mat-filtros { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; }
        .resumo-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
      `}</style>

      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', padding: '14px 24px', backgroundImage: `linear-gradient(rgba(10, 30, 56, 0.88), rgba(10, 30, 56, 0.94)), url(${bgCadetes})`, backgroundSize: 'cover', backgroundPosition: 'center 25%', backgroundColor: cores.painel, borderBottom: `1px solid ${cores.borda}`, position: 'sticky', top: 0, zIndex: 10, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <img src={brasaoApm} alt="Brasão da Academia" style={{ width: '46px', height: 'auto' }} />
          <div>
            <h1 style={{ margin: 0, fontSize: '18px', color: cores.texto }}>Instrutores e Matérias por Turma</h1>
            <p style={{ margin: 0, fontSize: '11px', color: cores.textoMuted, textTransform: 'uppercase', letterSpacing: '1px' }}>Coordenação Acadêmica — Academia de Polícia Militar</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => navigate('/coordenacao', { state: { turmaId: filtroTurma, pelotaoId: filtroPelotao } })}
            style={{ padding: '8px 14px', backgroundColor: cores.painelAlt, border: `1px solid ${cores.ouro}`, color: cores.ouro, borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}
          >
            ← Voltar para Coordenação (QTS)
          </button>
          <button
            type="button"
            onClick={() => navigate('/painel')}
            style={{ padding: '8px 14px', backgroundColor: 'transparent', border: `1px solid ${cores.borda}`, color: cores.textoMuted, borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}
          >
            Painel Principal
          </button>
        </div>
      </header>

      <main className="inst-mat-main">
        <section style={{ padding: '20px', backgroundColor: cores.painel, border: `1px solid ${cores.borda}`, borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="inst-mat-filtros">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '200px' }}>
              <label htmlFor="im-turma" style={{ fontSize: '12px', color: cores.textoMuted, fontWeight: 'bold' }}>Turma</label>
              <select
                id="im-turma"
                value={filtroTurma}
                onChange={(e) => handleTrocarTurma(e.target.value)}
                style={{ padding: '9px 10px', borderRadius: '5px', border: `1px solid ${cores.borda}`, backgroundColor: cores.bgDark, color: cores.texto, fontSize: '13px' }}
              >
                <option value="">Todas as Turmas</option>
                {turmas.map(t => (
                  <option key={t.id} value={t.id}>{t.nome}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '200px' }}>
              <label htmlFor="im-pelotao" style={{ fontSize: '12px', color: cores.textoMuted, fontWeight: 'bold' }}>Pelotão</label>
              <select
                id="im-pelotao"
                value={filtroPelotao}
                onChange={(e) => setFiltroPelotao(e.target.value)}
                style={{ padding: '9px 10px', borderRadius: '5px', border: `1px solid ${cores.borda}`, backgroundColor: cores.bgDark, color: cores.texto, fontSize: '13px' }}
              >
                <option value="">Todos os Pelotões</option>
                {pelotoesDaTurma.map(p => (
                  <option key={p.id} value={p.id}>{p.nome}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, minWidth: '240px' }}>
              <label htmlFor="im-busca" style={{ fontSize: '12px', color: cores.textoMuted, fontWeight: 'bold' }}>Buscar Instrutor, Matrícula ou Matéria</label>
              <input
                id="im-busca"
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Ex.: Silva, 123456, Legislação..."
                style={{ padding: '9px 12px', borderRadius: '5px', border: `1px solid ${cores.borda}`, backgroundColor: cores.bgDark, color: cores.texto, fontSize: '13px' }}
              />
            </div>

            {(filtroTurma || filtroPelotao || busca) && (
              <button
                type="button"
                onClick={() => {
                  setFiltroTurma('');
                  setFiltroPelotao('');
                  setBusca('');
                }}
                style={{ padding: '9px 14px', borderRadius: '5px', border: `1px solid ${cores.borda}`, backgroundColor: cores.painelAlt, color: cores.texto, fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
              >
                Limpar Filtros
              </button>
            )}
          </div>

          <div className="resumo-cards">
            <div style={{ backgroundColor: cores.painelAlt, border: `1px solid ${cores.borda}`, borderRadius: '8px', padding: '12px 14px' }}>
              <div style={{ fontSize: '11px', color: cores.textoMuted, textTransform: 'uppercase' }}>Instrutores Exibidos</div>
              <div style={{ fontSize: '20px', fontWeight: 'bold', color: cores.ouro, marginTop: '2px' }}>{instrutoresFiltrados.length}</div>
            </div>
            <div style={{ backgroundColor: cores.painelAlt, border: `1px solid ${cores.borda}`, borderRadius: '8px', padding: '12px 14px' }}>
              <div style={{ fontSize: '11px', color: cores.textoMuted, textTransform: 'uppercase' }}>Matérias Vinculadas</div>
              <div style={{ fontSize: '20px', fontWeight: 'bold', color: cores.texto, marginTop: '2px' }}>{totalMateriasExibidas}</div>
            </div>
            <div style={{ backgroundColor: cores.painelAlt, border: `1px solid ${cores.borda}`, borderRadius: '8px', padding: '12px 14px' }}>
              <div style={{ fontSize: '11px', color: cores.textoMuted, textTransform: 'uppercase' }}>Perfil Ativo</div>
              <div style={{ fontSize: '14px', fontWeight: 'bold', color: cores.verde, marginTop: '6px' }}>{usuario?.papel || usuario?.role || 'COORDENADOR'}</div>
            </div>
          </div>
        </section>

        <section style={{ padding: '20px', backgroundColor: cores.painel, border: `1px solid ${cores.borda}`, borderRadius: '10px' }}>
          <h2 style={{ marginTop: 0, marginBottom: '14px', fontSize: '16px', color: cores.ouro, borderBottom: `1px solid ${cores.borda}`, paddingBottom: '10px' }}>
            Lista de Instrutores e Matérias
          </h2>

          {carregando ? (
            <p style={{ color: cores.textoMuted, fontSize: '14px' }}>Carregando instrutores e matérias...</p>
          ) : instrutoresFiltrados.length === 0 ? (
            <p style={{ color: cores.textoMuted, fontSize: '14px' }}>
              Nenhum instrutor encontrado com os filtros atuais.
            </p>
          ) : (
            <div className="inst-mat-grid">
              {instrutoresFiltrados.map(inst => (
                <article
                  key={inst.id}
                  style={{
                    backgroundColor: cores.painelAlt,
                    border: `1px solid ${cores.borda}`,
                    borderRadius: '8px',
                    padding: '14px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', borderBottom: `1px solid ${cores.borda}`, paddingBottom: '8px' }}>
                    <div>
                      <div style={{ fontWeight: 'bold', fontSize: '15px', color: cores.texto }}>
                        {inst.nomeGuerra || inst.nome}
                      </div>
                      {inst.nomeGuerra && inst.nome && (
                        <div style={{ fontSize: '12px', color: cores.textoMuted }}>{inst.nome}</div>
                      )}
                    </div>
                    <span style={{ fontSize: '12px', color: cores.ouro, fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                      Mat. {inst.matricula || '-'}
                    </span>
                  </div>

                  <div style={{ fontSize: '12px', color: cores.textoMuted, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div>
                      <strong style={{ color: cores.texto }}>Turma(s):</strong>{' '}
                      {inst.turmasVinculadas.length > 0
                        ? inst.turmasVinculadas.map(t => t.nome).join(', ')
                        : 'Nenhuma turma vinculada'}
                    </div>
                    <div>
                      <strong style={{ color: cores.texto }}>Pelotão(ões):</strong>{' '}
                      {inst.pelotoesVinculados.length > 0
                        ? inst.pelotoesVinculados.map(p => p.nome).join(', ')
                        : 'Nenhum pelotão vinculado'}
                    </div>
                    {inst.situacao && (
                      <div>
                        <strong style={{ color: cores.texto }}>Situação:</strong> {inst.situacao}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 'bold', color: cores.ouro, textTransform: 'uppercase' }}>
                      Matérias do Instrutor ({inst.materiasVinculadas.length})
                    </div>

                    {inst.materiasVinculadas.length === 0 ? (
                      <div style={{ fontSize: '12px', color: cores.textoMuted, fontStyle: 'italic' }}>
                        Nenhuma matéria vinculada a este instrutor.
                      </div>
                    ) : (
                      inst.materiasVinculadas.map(mat => (
                        <div
                          key={mat.id}
                          style={{
                            backgroundColor: cores.bgDark,
                            border: `1px solid ${cores.borda}`,
                            borderRadius: '6px',
                            padding: '8px 10px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '3px'
                          }}
                        >
                          <div style={{ fontWeight: 'bold', fontSize: '13px', color: cores.texto }}>
                            {mat.nome}
                          </div>
                          {mat.pelotoesDaMateria.length > 0 && (
                            <div style={{ fontSize: '11px', color: cores.ouro }}>
                              Pelotão(ões): <strong>{mat.pelotoesDaMateria.join(', ')}</strong>
                            </div>
                          )}
                          <div style={{ fontSize: '11px', color: cores.textoMuted, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                            <span>Semestre: <strong>{mat.semestreNome}</strong></span>
                            <span>
                              CH: <strong>{mat.cargaMinistrada}h</strong> / {mat.cargaTotal}h (Restam <strong>{mat.cargaRestante}h</strong>)
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
