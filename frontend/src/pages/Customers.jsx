import MasterData from './MasterData';

const config = {
  title: 'Customers',
  subtitle: 'Manage customer contact information.',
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

export default function Customers() {
  return (
    <MasterData kind="customers" config={config} />
  );
}
