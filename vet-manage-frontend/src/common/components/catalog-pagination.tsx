import './catalog-pagination.css';

type CatalogPaginationProps = {
  label: string;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
};

export function CatalogPagination({ label, total, page, pageSize, onPageChange, onPageSizeChange }: CatalogPaginationProps) {
  if (total === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);
  const range = start === end ? start : `${start}–${end}`;

  return (
    <nav className="catalog-pagination" aria-label={label}>
      <p role="status">{range} de {total} {total === 1 ? 'resultado' : 'resultados'}</p>
      <div className="catalog-pagination__controls">
        <label>Filas por página
          <select value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))}>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </label>
        <button type="button" className="button button--ghost button--small" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Anterior</button>
        <button type="button" className="button button--ghost button--small" disabled={end >= total} onClick={() => onPageChange(page + 1)}>Siguiente</button>
      </div>
    </nav>
  );
}
