import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Painel from './pages/Painel';
import Coordenacao from './pages/Coordenacao';
import InstrutoresMaterias from './pages/InstrutoresMaterias';
import ListaUsuarios from './pages/ListaUsuarios';
import MinhasAtribuicoes from './pages/MinhasAtribuicoes';
import ResponderAtribuicao from './pages/ResponderAtribuicao';
import VisualizarAvaliacao from './pages/VisualizarAvaliacao.jsx';
import AvaliacoesUsuario from './pages/AvaliacoesUsuario.jsx';
import PrimeiroAcesso from './pages/PrimeiroAcesso';
import AcompanharCiclo from './pages/AcompanharCiclo';
import RecuperarSenha from './pages/RecuperarSenha';
import RankingCiclo from './pages/RankingCiclo';
import RotaProtegida from './pages/RotaProtegida';

const PAPEIS_COORDENACAO = ['INSTRUTOR', 'ADMIN', 'GESTOR', 'COORDENADOR'];
const PAPEIS_GESTAO_COORDENACAO = ['ADMIN', 'GESTOR', 'COORDENADOR'];

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/painel"
          element={
            <RotaProtegida>
              <Painel />
            </RotaProtegida>
          }
        />

        <Route
          path="/coordenacao"
          element={
            <RotaProtegida papeisPermitidos={PAPEIS_COORDENACAO}>
              <Coordenacao />
            </RotaProtegida>
          }
        />

        <Route
          path="/coordenacao/instrutores-materias"
          element={
            <RotaProtegida papeisPermitidos={PAPEIS_GESTAO_COORDENACAO}>
              <InstrutoresMaterias />
            </RotaProtegida>
          }
        />

        <Route
          path="/usuarios"
          element={
            <RotaProtegida>
              <ListaUsuarios />
            </RotaProtegida>
          }
        />

        <Route
          path="/minhas-atribuicoes"
          element={
            <RotaProtegida>
              <MinhasAtribuicoes />
            </RotaProtegida>
          }
        />

        <Route
          path="/responder-atribuicao/:id"
          element={
            <RotaProtegida>
              <ResponderAtribuicao />
            </RotaProtegida>
          }
        />

        <Route
          path="/visualizar-avaliacao/:id"
          element={
            <RotaProtegida>
              <VisualizarAvaliacao />
            </RotaProtegida>
          }
        />

        <Route
          path="/avaliacoes-usuario/:id"
          element={
            <RotaProtegida papeisPermitidos={['ADMIN', 'GESTOR']}>
              <AvaliacoesUsuario />
            </RotaProtegida>
          }
        />

        <Route
          path="/primeiro-acesso"
          element={
            <RotaProtegida>
              <PrimeiroAcesso />
            </RotaProtegida>
          }
        />

        <Route
          path="/acompanhar-ciclo"
          element={
            <RotaProtegida papeisPermitidos={['ADMIN', 'GESTOR']}>
              <AcompanharCiclo />
            </RotaProtegida>
          }
        />

        <Route path="/recuperar-senha" element={<RecuperarSenha />} />

        <Route
          path="/ranking"
          element={
            <RotaProtegida papeisPermitidos={['ADMIN', 'GESTOR']}>
              <RankingCiclo />
            </RotaProtegida>
          }
        />

        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
