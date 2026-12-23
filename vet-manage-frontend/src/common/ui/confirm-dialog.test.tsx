import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './index';

describe('ConfirmDialog', () => {
  it('renderiza en tono primario y ejecuta confirmar y cancelar', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ConfirmDialog
        open
        title="Inactivar cliente"
        tone="primary"
        confirmLabel="Confirmar"
        onConfirm={onConfirm}
        onCancel={onCancel}
      >
        <p>Descripción de prueba</p>
      </ConfirmDialog>,
    );

    const confirmBtn = screen.getByRole('button', { name: 'Confirmar' });
    expect(confirmBtn).toHaveClass('vm-btn--primary');

    await user.click(confirmBtn);
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('usa el botón de peligro en tono danger y bloquea el cierre mientras envía', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    const { rerender } = render(
      <ConfirmDialog
        open
        title="Dar de baja"
        tone="danger"
        confirmLabel="Confirmar baja"
        onConfirm={vi.fn()}
        onCancel={onCancel}
      >
        <p>Acción definitiva</p>
      </ConfirmDialog>,
    );

    expect(screen.getByRole('button', { name: 'Confirmar baja' })).toHaveClass('vm-btn--danger-solid');

    rerender(
      <ConfirmDialog
        open
        title="Dar de baja"
        tone="danger"
        confirmLabel="Confirmar baja"
        submitting
        onConfirm={vi.fn()}
        onCancel={onCancel}
      >
        <p>Acción definitiva</p>
      </ConfirmDialog>,
    );

    expect(screen.getByRole('button', { name: 'Guardando…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeDisabled();

    await user.keyboard('{Escape}');
    await user.click(screen.getByTestId('confirm-dialog-backdrop'));
    expect(onCancel).not.toHaveBeenCalled();
  });
});
