import MasterData from './MasterData';

const config = {
  title: 'Products',
  subtitle: 'Manage catalog, prices and availability.',
  fields: [
    ['name', 'Product name', 'text', true],
    ['sku', 'SKU', 'text', true],
    ['barcode', 'Barcode', 'text'],
    ['category', 'Category', 'category', true],
    ['cost_price', 'Cost price', 'money', true],
    ['selling_price', 'Selling price', 'money', true],
    ['low_stock_threshold', 'Low stock threshold', 'number', true],
    ['image', 'Product image', 'file'],
    ['is_active', 'Active', 'checkbox']
  ],
  defaults: {
    name: '',
    sku: '',
    barcode: '',
    category: '',
    cost_price: '0.00',
    selling_price: '0.00',
    low_stock_threshold: 5,
    is_active: true
  }
};

export default function Products() {
  return (
    <MasterData kind="products" config={config} />
  );
}
