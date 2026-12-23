export interface ItemsResponse<T> {
  items: T[];
  total: number;
}

export interface ItemsPaginatedResponse<T> extends ItemsResponse<T> {
  page: number;
  pageSize: number;
  totalPages: number;
}
