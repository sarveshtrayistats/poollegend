import api from './api';

const SURVEY_PREFIX = '/survey';

function toErrorMessage(err: any): string {
  if (err?.isHtmlResponse) {
    return 'Server is not available right now or the endpoint is wrong. Please try again shortly.';
  }
  const data = err?.response?.data;
  if (data) {
    const msg = data.result || data.message;
    if (typeof msg === 'string') return msg;
  }
  const status = err?.response?.status;
  if (status === 404) return 'Survey service not found (404). Please check the route.';
  if (status && status >= 500) return 'A server error occurred. Please try again shortly.';
  if (err?.message) return err.message;
  return 'Something went wrong';
}

export interface RawTSSurvey {
  id: number;
  CPI: number;
  SurveyGUID: string;
  LOI: number;
  LiveURL: string;
  Category: string;
  surveyName: string;
  rating: number;
  LangCode: string;
  IR: number;
  ClientId: string;
  ClientName: string;
}

export interface SurveyListItem {
  id: string;
  title: string;
  category: string;
  LOI: number | null;
  CPI: number;
  LiveURL: string;
  rating: number;
  raw: RawTSSurvey;
}

export interface CreateParticipantPayload {
  uid?: string | null;
  visitorId?: string | null;
  type: number;
  landing_url: string;
  cpi: number;
  surveyId: string | null;
  loi?: number | null;
  platform: string;
}

export interface CreateParticipantResult {
  participant_id: string;
  landing_url: string;
}

export interface UpdateParticipantPayload {
  pid: string;
  participant_status: number | string;
  return_url: string;
  sid?: string;
}

export interface UpdateParticipantResult {
  success: boolean;
  message: string;
  participant_status: number | string;
  isGuestUser?: boolean;
  visitorId?: string | null;
  survey_cpi?: string;
}

export function mapSurveyItem(item: RawTSSurvey): SurveyListItem {
  return {
    id: item.SurveyGUID,
    title: item.surveyName || item.Category || 'Survey',
    category: item.Category,
    LOI: item.LOI != null ? Math.round(Number(item.LOI)) : null,
    CPI: Math.round(Number(item.CPI) || 0),
    LiveURL: item.LiveURL,
    rating: item.rating,
    raw: item,
  };
}

export async function getSurveyFromTS(userId?: string | number): Promise<SurveyListItem[]> {
  try {
    const res = await api.get(`${SURVEY_PREFIX}/getSurveyFromTS`, {
      params: userId ? { userId } : {},
    });
    const list = res.data?.result?.data;
    if (!Array.isArray(list)) return [];
    return list.map(mapSurveyItem);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
}

export async function createParticipant(
  payload: CreateParticipantPayload,
): Promise<CreateParticipantResult> {
  try {
    const res = await api.post(`${SURVEY_PREFIX}/create-participant`, payload);
    const r = res.data?.result;
    const candidate = r?.landing_url ? r : r?.result?.landing_url ? r.result : r?.data?.landing_url ? r.data : r;
    if (!candidate?.landing_url) {
      throw new Error('Could not get the survey link. Please try again.');
    }
    return {
      participant_id: candidate.participant_id ?? candidate.pid,
      landing_url: candidate.landing_url,
    };
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
}

export async function updateParticipant(
  payload: UpdateParticipantPayload,
): Promise<UpdateParticipantResult> {
  try {
    const res = await api.post(`${SURVEY_PREFIX}/update-participant`, payload);
    return res.data?.result as UpdateParticipantResult;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
}

export async function recordConsent(params: {
  uid?: string | null;
  visitorId?: string | null;
  surveyName: string;
}): Promise<{ success: boolean; message: string }> {
  try {
    const res = await api.post(`${SURVEY_PREFIX}/record-consent`, params);
    return res.data?.result;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
}