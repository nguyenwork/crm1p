-- Dành mã số cho Case, không tái sử dụng mã sau khi xóa.
create sequence case_number start with 100000;
create unique index customers_cif on records ((data->>'cif')) where app_id = 'customers';
create index records_customer on records ((data->>'customerId'));
create index records_case on records ((data->>'caseNum'));
