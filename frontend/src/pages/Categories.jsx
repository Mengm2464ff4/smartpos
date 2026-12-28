import MasterData from './MasterData';

const config = {
  title: 'Categories',
  subtitle: 'Organize your product catalog.',
  fields: [['name', 'Category name', 'text', true]],
  defaults: { name: '' }
};

export default function Categories() {
  return (
    <MasterData kind="categories" config={config} />
  );
}
