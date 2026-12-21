export class HttpError extends Error {
  constructor(public status: number, message: string, public code = 'error') {
    super(message);
  }
}
export const badRequest = (m: string) => new HttpError(400, m, 'bad_request');
export const notFound = (m = 'Không tìm thấy.') => new HttpError(404, m, 'not_found');
export const forbidden = (m = 'Bạn không có quyền thực hiện thao tác này.') => new HttpError(403, m, 'forbidden');
export const conflict = (m: string) => new HttpError(409, m, 'conflict');
