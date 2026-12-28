import MasterData from './MasterData';

const config = {
  title: 'Suppliers',
  subtitle: 'Manage your supplier directory.',
  fields: [
    ['name', 'Name', 'text', true],
    ['phone', 'Phone', 'text'],
    ['email', 'Email', 'email'],
    ['address', 'Address', 'textarea'],
    ['is_active', 'Active', 'checkbox']
  ],
  defaults: {
    name: '',
    phone: '',
    email: '',
    address: '',
    is_active: true
  }
};

export default function Suppliers() {
  return (
    <MasterData kind="suppliers" config={config} />
  );
}
