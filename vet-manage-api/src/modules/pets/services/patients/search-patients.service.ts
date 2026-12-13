import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import type { PatientSearchResponse } from '../../dtos/patients/patient-search-response.dto.js';
import {
  PATIENT_SEARCH_SHORT_MESSAGE,
  type SearchPatientsQueryDto,
} from '../../dtos/patients/search-patients-query.dto.js';
import { PatientRepository } from '../../repositories/patient.repository.js';
import { normalizeSearch } from './normalize-search.js';
import { toPatientItem } from './patient-response.js';

export const PATIENT_QUERY_MESSAGES = {
  shortSearch: PATIENT_SEARCH_SHORT_MESSAGE,
};

@Injectable()
export class SearchPatientsService {
  constructor(private readonly repository: PatientRepository) {}

  async search(query: SearchPatientsQueryDto): Promise<PatientSearchResponse> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const search = query.search?.trim();

    if (search && normalizeSearch(search).length === 1) {
      throw ApiException.badRequest(PATIENT_QUERY_MESSAGES.shortSearch);
    }

    const { patients, total } = await this.repository.searchPatients({ search, page, pageSize });

    return {
      items: patients.map(toPatientItem),
      page,
      pageSize,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
    };
  }
}
