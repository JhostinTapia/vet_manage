import { StethoscopeIcon } from '../../prescriptions/components/prescription-icons';
import {
  ATTENTION_LIMITS as L,
  countWords,
  type AttentionFieldErrors,
} from '../attention-rules';
import { AttentionCard } from './attention-card';

type Props = {
  reasonForVisit: string;
  diagnosis: string;
  observations: string;
  errors: AttentionFieldErrors;
  disabled?: boolean;
  readOnly?: boolean;
  metaLabel?: string;
  onChangeReason?: (value: string) => void;
  onChangeDiagnosis?: (value: string) => void;
  onChangeObservations?: (value: string) => void;
  onBlurReason?: () => void;
  onBlurDiagnosis?: () => void;
  onBlurObservations?: () => void;
};

export function AttentionConsultationSection({
  reasonForVisit,
  diagnosis,
  observations,
  errors,
  disabled = false,
  readOnly = false,
  metaLabel,
  onChangeReason,
  onChangeDiagnosis,
  onChangeObservations,
  onBlurReason,
  onBlurDiagnosis,
  onBlurObservations,
}: Props) {
  return (
    <AttentionCard
      id="ca-consultation-title"
      icon={<StethoscopeIcon size={20} />}
      tone="blue"
      title="Consulta"
      headerRight={metaLabel ? <span className="ca-card__meta vm-table__num">{metaLabel}</span> : null}
    >
      {readOnly ? (
        <div className="ca-readonly-fields">
          <div>
            <span className="ca-field-label">Motivo de la consulta</span>
            <div className="ca-ro-box">{reasonForVisit}</div>
          </div>
          <div>
            <span className="ca-field-label">Diagnóstico</span>
            <div className="ca-ro-box">{diagnosis}</div>
          </div>
          <div>
            <span className="ca-field-label">Observaciones</span>
            <div className="ca-ro-box">{observations.trim() || 'Sin observaciones adicionales.'}</div>
          </div>
        </div>
      ) : (
        <div className="ca-consultation__fields">
          <div className="vm-field">
            <label className="ca-field-label" htmlFor="ca-reason">
              Motivo de la consulta <span className="vm-field__required">*</span>
            </label>
            <div className="ca-input-wrap">
              <input
                id="ca-reason"
                className="ca-input ca-input--counter"
                value={reasonForVisit}
                maxLength={220}
                disabled={disabled}
                aria-invalid={Boolean(errors.reasonForVisit)}
                placeholder="Describa la razón de la cita"
                onChange={(event) => onChangeReason?.(event.target.value)}
                onBlur={() => onBlurReason?.()}
              />
              <span
                className={`ca-input-counter vm-table__num${reasonForVisit.trim().length > L.reasonMax ? ' is-error' : ''}`}
              >
                {reasonForVisit.trim().length}/{L.reasonMax}
              </span>
            </div>
            {errors.reasonForVisit ? <small className="vm-field__error">{errors.reasonForVisit}</small> : null}
          </div>

          <div className="vm-field">
            <label className="ca-field-label" htmlFor="ca-diagnosis">
              Diagnóstico <span className="vm-field__required">*</span>
            </label>
            <div className="ca-textarea-wrap">
              <textarea
                id="ca-diagnosis"
                value={diagnosis}
                rows={4}
                maxLength={720}
                disabled={disabled}
                aria-invalid={Boolean(errors.diagnosis)}
                placeholder="Ingrese el diagnóstico"
                onChange={(event) => onChangeDiagnosis?.(event.target.value)}
                onBlur={() => onBlurDiagnosis?.()}
              />
              <span
                className={`ca-textarea-counter vm-table__num${diagnosis.trim().length > L.diagnosisMax ? ' is-error' : ''}`}
              >
                {diagnosis.trim().length}/{L.diagnosisMax}
              </span>
            </div>
            {errors.diagnosis ? <small className="vm-field__error">{errors.diagnosis}</small> : null}
          </div>

          <div className="vm-field">
            <label className="ca-field-label" htmlFor="ca-observations">
              Observaciones
            </label>
            <div className="ca-textarea-wrap">
              <textarea
                id="ca-observations"
                value={observations}
                rows={2}
                maxLength={220}
                disabled={disabled}
                aria-invalid={Boolean(errors.observations)}
                placeholder="Opcional"
                onChange={(event) => onChangeObservations?.(event.target.value)}
                onBlur={() => onBlurObservations?.()}
              />
              <span
                className={`ca-textarea-counter vm-table__num${countWords(observations) > L.observationsWordsMax || observations.trim().length > L.observationsMax ? ' is-error' : ''}`}
              >
                {countWords(observations)}/{L.observationsWordsMax} palabras
              </span>
            </div>
            {errors.observations ? <small className="vm-field__error">{errors.observations}</small> : null}
          </div>
        </div>
      )}
    </AttentionCard>
  );
}
