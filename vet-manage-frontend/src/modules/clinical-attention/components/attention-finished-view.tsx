import { PrescriptionSection } from '../../prescriptions/components/prescription-section';
import type { PrescriptionSnapshot } from '../../prescriptions/hooks/use-prescription';
import type { ClinicalAttentionContext } from '../../scheduling/appointments/types';
import { AttentionActionDock } from './attention-action-dock';
import { AttentionConsultationSection } from './attention-consultation-section';

type Props = {
  context: ClinicalAttentionContext;
  prescriptionReloadKey: number;
  prescriptionSnapshot: PrescriptionSnapshot | null;
  canReadHistory: boolean;
  onPrescriptionSnapshot: (snapshot: PrescriptionSnapshot) => void;
  onCorrect: () => void;
};

export function AttentionFinishedView({
  context,
  prescriptionReloadKey,
  prescriptionSnapshot,
  canReadHistory,
  onPrescriptionSnapshot,
  onCorrect,
}: Props) {
  const attention = context.clinicalAttention;
  const historyUrl = `/pets/${context.patient.id}?tab=historia`;
  const canExportPdf = Boolean(
    prescriptionSnapshot?.canExportPdf && prescriptionSnapshot?.hasSavedPrescription,
  );

  return (
    <>
      <div className="ca-workspace">
        <div className="ca-workspace__left">
          <AttentionConsultationSection
            reasonForVisit={attention?.reasonForVisit ?? ''}
            diagnosis={attention?.diagnosis ?? ''}
            observations={attention?.observations ?? ''}
            errors={{}}
            readOnly
            metaLabel={attention?.createdAtLabel ? `Registrada el ${attention.createdAtLabel}` : undefined}
          />
        </div>

        <div className="ca-workspace__right">
          <PrescriptionSection
            appointmentId={context.appointmentId}
            reloadKey={prescriptionReloadKey}
            readOnly
            onSnapshotChange={onPrescriptionSnapshot}
          />
        </div>
      </div>

      <AttentionActionDock
        mode="finished"
        historyUrl={historyUrl}
        canReadHistory={canReadHistory}
        canExportPdf={canExportPdf}
        generatingPdf={Boolean(prescriptionSnapshot?.generatingPdf)}
        onCorrect={onCorrect}
        onGeneratePdf={() => {
          void prescriptionSnapshot?.generatePdf();
        }}
      />
    </>
  );
}
