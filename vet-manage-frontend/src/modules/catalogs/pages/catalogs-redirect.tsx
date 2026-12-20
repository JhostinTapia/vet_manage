import { Navigate } from 'react-router-dom';
import { useAuth } from '../../auth/auth-context';

export function CatalogsRedirect() {
  const { hasPermission } = useAuth();

  if (hasPermission('species:read') || hasPermission('breeds:read')) {
    return <Navigate to="/catalogs/species" replace />;
  }
  if (hasPermission('procedures:read')) {
    return <Navigate to="/catalogs/procedures" replace />;
  }
  return <Navigate to="/" replace />;
}
