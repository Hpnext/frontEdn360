import React from 'react';
import { Navigate } from 'react-router-dom';

function RotaProtegida({ children, papeisPermitidos }) {
  const token = localStorage.getItem('auth_token');
  const papelUsuario = String(localStorage.getItem('papel_usuario') || '')
    .trim()
    .toUpperCase();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (Array.isArray(papeisPermitidos) && papeisPermitidos.length > 0) {
    const permitidosNormalizados = papeisPermitidos.map(p => String(p).trim().toUpperCase());
    if (permitidosNormalizados.includes('ADMIN') || permitidosNormalizados.includes('GESTOR')) {
      permitidosNormalizados.push('COORDENADOR');
    }

    if (!permitidosNormalizados.includes(papelUsuario)) {
      console.warn('Acesso negado: Papel atual é', papelUsuario);
      return <Navigate to="/painel" replace />;
    }
  }

  return children;
}

export default RotaProtegida;