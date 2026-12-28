import { ErrorMessage } from './ErrorMessage';
import { Loading } from './Loading';
import { Table } from './Table';
import { Pagination } from './Pagination';

export function ListBody({ list, columns }) {
  return <>
    <ErrorMessage error={list.error} />
    {list.loading ? <Loading /> : !list.error && <>
      <Table columns={columns} rows={list.rows} />
      <Pagination {...list} />
    </>}
  </>;
}
