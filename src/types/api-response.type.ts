export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiResponse<T = null> {
  status: number;
  success: boolean;
  message: string;
  payload: T;
  meta?: PaginationMeta;
  error?: string | string[] | Record<string, unknown>;
  timestamp: string;
}

export interface HealthCheckPayload {
  service: string;
  environment: string;
  uptime: number;
}