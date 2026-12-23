import { Link } from 'react-router-dom';
import { CheckIcon, InfoIcon } from '../../../common/components/icons';
import { DownloadIcon, PencilIcon } from '../../prescriptions/components/prescription-icons';
import { ATTENTION_MESSAGES } from '../attention-rules';

type ActiveDockProps = {
  mode: 'active';
  consultationReady: boolean;
  prescriptionSaved: boolean;
  prescriptionDirty: boolean;
  saving: boolean;
  blocked: boolean;
  onCancel: () => void;
  onSave: () => void;
};

type FinishedDockProps = {
  mode: 'finished';
  historyUrl: string;
  canReadHistory: boolean;
  canExportPdf: boolean;
  generatingPdf: boolean;
  onCorrect: () => void;
  onGeneratePdf: () => void;
};

type Props = ActiveDockProps | FinishedDockProps;

export function AttentionActionDock(props: Props) {
  if (props.mode === 'finished') {
    return (
      <div className="ca-dock-wrap">
        <div className="ca-dock ca-dock--finished" role="region" aria-label="Acciones de la atención finalizada">
          <div className="ca-dock__status-pills">
            <span className="ca-dock__pill ca-dock__pill--done">
              <CheckIcon size={13} />
              Finalizada
            </span>
          </div>
          <div className="ca-dock__actions">
            <Link className="vm-btn vm-btn--secondary" to="/appointments/appointments">
              Volver a citas
            </Link>
            <button type="button" className="vm-btn vm-btn--secondary" onClick={props.onCorrect}>
              <PencilIcon size={14} />
              Corregir
            </button>
            {props.canReadHistory ? (
              <Link className="vm-btn vm-btn--secondary" to={props.historyUrl}>
                Ver historia clínica
              </Link>
            ) : null}
            {props.canExportPdf ? (
              <button
                type="button"
                className="vm-btn vm-btn--primary"
                disabled={props.generatingPdf}
                onClick={props.onGeneratePdf}
              >
                <DownloadIcon size={15} />
                {props.generatingPdf ? 'Generando PDF…' : 'Generar PDF'}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ca-dock-wrap">
      {props.prescriptionDirty ? (
        <div className="ca-dock__warning" role="status">
          <InfoIcon size={15} />
          <span>{ATTENTION_MESSAGES.prescriptionUnsavedBlock}</span>
        </div>
      ) : null}

      <div className="ca-dock" role="region" aria-label="Acciones de la atención clínica">
        <div className="ca-dock__status-pills">
          <span className={`ca-dock__pill${props.consultationReady ? ' ca-dock__pill--done' : ''}`}>
            {props.consultationReady ? <CheckIcon size={13} /> : null}
            Consulta
          </span>
          {props.prescriptionDirty ? (
            <span className="ca-dock__pill ca-dock__pill--warn">Receta sin guardar</span>
          ) : props.prescriptionSaved ? (
            <span className="ca-dock__pill ca-dock__pill--done">
              <CheckIcon size={13} />
              Receta
            </span>
          ) : null}
        </div>

        <div className="ca-dock__actions">
          <button
            type="button"
            className="vm-btn vm-btn--secondary"
            disabled={props.saving}
            onClick={props.onCancel}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="vm-btn vm-btn--primary"
            disabled={props.saving || props.blocked || props.prescriptionDirty || !props.consultationReady}
            onClick={props.onSave}
          >
            {props.saving ? 'Guardando…' : 'Guardar Atención Clínica'}
          </button>
        </div>
      </div>
    </div>
  );
}
