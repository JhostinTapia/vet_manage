import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SidePanel } from './index';

function Harness({ closeDisabled = false }: { closeDisabled?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>Ver</button>
      <SidePanel
        open={open}
        onClose={() => setOpen(false)}
        ariaLabel="Detalle del cliente"
        closeDisabled={closeDisabled}
        header={<h2>Carlos Pérez</h2>}
        footer={<button type="button">Editar</button>}
      >
        <p>Contenido del panel</p>
      </SidePanel>
    </div>
  );
}

describe('SidePanel', () => {
  it('mueve el foco al abrir, cierra con Esc y devuelve el foco al botón que lo abrió', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const opener = screen.getByRole('button', { name: 'Ver' });
    await user.click(opener);

    const dialog = screen.getByRole('dialog', { name: 'Detalle del cliente' });
    expect(dialog).toBeInTheDocument();
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('cierra al hacer clic en el fondo y devuelve el foco', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const opener = screen.getByRole('button', { name: 'Ver' });
    await user.click(opener);
    await user.click(screen.getByTestId('side-panel-backdrop'));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('bloquea el cierre cuando closeDisabled es true', async () => {
    const user = userEvent.setup();
    render(<Harness closeDisabled />);

    await user.click(screen.getByRole('button', { name: 'Ver' }));
    await user.keyboard('{Escape}');
    await user.click(screen.getByTestId('side-panel-backdrop'));

    expect(screen.getByRole('dialog', { name: 'Detalle del cliente' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeDisabled();
  });
});
