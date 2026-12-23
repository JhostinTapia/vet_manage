import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Avatar, EmptyState, PageHeader, SearchInput, SegmentedTabs, StatusTag } from './index';

describe('common/ui primitives', () => {
  it('renderiza PageHeader con breadcrumb, título, descripción y acciones', () => {
    render(
      <PageHeader
        breadcrumb="Atención / Clientes"
        title="Clientes"
        description="Propietarios de las mascotas"
        actions={<button type="button">Registrar cliente</button>}
      />,
    );

    expect(screen.getByText('Atención / Clientes')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Clientes' })).toBeInTheDocument();
    expect(screen.getByText('Propietarios de las mascotas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Registrar cliente' })).toBeInTheDocument();
  });

  it('renderiza StatusTag con el tono solicitado y punto decorativo', () => {
    const { container } = render(<StatusTag tone="success">Activo</StatusTag>);
    expect(screen.getByText('Activo')).toHaveClass('vm-tag', 'vm-tag--success');
    expect(container.querySelector('.vm-tag__dot')).toBeInTheDocument();
  });

  it('deriva iniciales y color pastel en Avatar', () => {
    const { container, rerender } = render(<Avatar name="María Fernanda Castillo" />);
    const avatar = container.querySelector('.vm-avatar');
    expect(avatar).toHaveTextContent('MF');
    expect(avatar).toHaveAttribute('aria-hidden', 'true');

    rerender(<Avatar name="Jorge Salinas" muted />);
    expect(container.querySelector('.vm-avatar')).toHaveClass('vm-avatar--muted');
  });

  it('envía la búsqueda en SearchInput al presionar Enter', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    render(
      <SearchInput
        value="Carlos"
        label="Buscar clientes"
        placeholder="Cédula o nombre"
        onChange={onChange}
        onSubmit={onSubmit}
      />,
    );

    const input = screen.getByLabelText('Buscar clientes');
    await user.type(input, '{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('maneja role="tablist" y aria-selected en SegmentedTabs', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SegmentedTabs
        ariaLabel="Filtrar por estado"
        value="ACTIVE"
        onChange={onChange}
        options={[
          { value: 'ALL', label: 'Todos' },
          { value: 'ACTIVE', label: 'Activos' },
          { value: 'INACTIVE', label: 'Inactivos' },
        ]}
      />,
    );

    expect(screen.getByRole('tablist', { name: 'Filtrar por estado' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Activos' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Todos' })).toHaveAttribute('aria-selected', 'false');

    await user.click(screen.getByRole('tab', { name: 'Inactivos' }));
    expect(onChange).toHaveBeenCalledWith('INACTIVE');
  });

  it('renderiza EmptyState con mensaje y acción opcional', () => {
    render(
      <EmptyState
        title="Sin resultados"
        description="Intenta con otro criterio."
        action={<button type="button">Registrar nuevo cliente</button>}
      />,
    );

    expect(screen.getByText('Sin resultados')).toBeInTheDocument();
    expect(screen.getByText('Intenta con otro criterio.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Registrar nuevo cliente' })).toBeInTheDocument();
  });
});
