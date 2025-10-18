/**
 * 🔐 Hook para obtener tokens de forma segura
 * Simplifica el uso de la API protegida
 */

import { useState, useCallback } from 'react';

export const useSecureToken = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getToken = useCallback(async (provider) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // La API Key se puede obtener de una variable de entorno pública
          // (solo para identificar que viene de tu app, no es un secreto)
          'x-api-key': process.env.NEXT_PUBLIC_INTERNAL_API_KEY || 'default-key'
        },
        body: JSON.stringify({ provider })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Error ${response.status}`);
      }

      const data = await response.json();
      return data;

    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    getToken,
    loading,
    error
  };
};

// Ejemplo de uso:
/*
import { useSecureToken } from '@/hooks/useSecureToken';

function MyComponent() {
  const { getToken, loading, error } = useSecureToken();

  const handleAuth = async () => {
    try {
      const token = await getToken('stop');
      console.log('Token obtenido:', token);
    } catch (err) {
      console.error('Error:', err.message);
    }
  };

  return (
    <button onClick={handleAuth} disabled={loading}>
      {loading ? 'Obteniendo token...' : 'Obtener Token'}
    </button>
  );
}
*/