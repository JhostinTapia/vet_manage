import { Allow } from 'class-validator';

// Validate explicitly in the service so missing fields can be identified
// together and the API can preserve HU-13's exact business messages.
export class CreatePromotionDto {
  @Allow()
  batchId?: unknown;

  @Allow()
  percentage?: unknown;

  @Allow()
  startDate?: unknown;

  @Allow()
  endDate?: unknown;
}
