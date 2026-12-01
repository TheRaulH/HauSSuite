import { useState } from 'react'
import { PackageOpen, Search } from 'lucide-react'
import ProductRow from './ProductRow'
import { Card, StepHeading, EmptyBox, Chip } from '../suite/ui'

export default function ProductTable({
  products,
  onUpdateProduct,
  onDeleteProduct,
  onToggleSelect,
  onSelectMany,
  step,
}) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('todos') // todos | con-imagen | sin-imagen

  if (products.length === 0) {
    return (
      <EmptyBox icon={PackageOpen}>Importa un Excel para ver tus productos aquí.</EmptyBox>
    )
  }

  const term = search.trim().toLowerCase()
  const filtered = products.filter((p) => {
    const matchesSearch =
      term === '' ||
      p.nombre.toLowerCase().includes(term) ||
      (p.codigo ?? '').toLowerCase().includes(term) ||
      (p.codigoMostrar ?? '').toLowerCase().includes(term)

    const matchesFilter =
      filter === 'todos' ? true : filter === 'con-imagen' ? Boolean(p.imagen) : !p.imagen

    return matchesSearch && matchesFilter
  })

  const allFilteredSelected = filtered.length > 0 && filtered.every((p) => p.seleccionado)
  const selectedCount = products.filter((p) => p.seleccionado).length
  const withImage = products.filter((p) => p.imagen).length
  const FILTERS = [
    { id: 'todos', label: 'Todos', count: products.length },
    { id: 'con-imagen', label: 'Con imagen', count: withImage },
    { id: 'sin-imagen', label: 'Sin imagen', count: products.length - withImage },
  ]

  return (
    <Card aria-label="Productos">
      <StepHeading
        step={step}
        title="Productos"
        hint="Edita cualquier celda; marca los que quieres generar."
        aside={
          <Chip tone="sand">
            {selectedCount} de {products.length} seleccionados
          </Chip>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden />
          <input
            type="text"
            placeholder="Buscar por nombre o código..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-sm border border-gray-300 rounded-full pl-9 pr-3 py-1.5 outline-none focus:border-haus-blue focus:ring-2 focus:ring-haus-blue/20"
          />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por imagen">
          {FILTERS.map((f) => {
            const active = filter === f.id
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(f.id)}
                className={`px-3.5 py-1.5 rounded-full text-sm border-2 transition-colors ${
                  active ? 'border-haus-blue text-haus-blue bg-white font-semibold' : 'border-transparent bg-haus-cream text-gray-600 hover:bg-haus-sky'
                }`}
              >
                {f.label} <span className="tabular-nums">{f.count}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="overflow-x-auto border border-haus-sky rounded-2xl bg-white">
        <table className="w-full text-left">
          <thead className="bg-haus-cream text-xs uppercase tracking-wide text-haus-blue">
            <tr>
              <th className="px-2 py-2.5 w-10">
                <input
                  type="checkbox"
                  className="accent-haus-blue"
                  aria-label="Seleccionar todos los productos visibles"
                  checked={allFilteredSelected}
                  onChange={(e) =>
                    onSelectMany(filtered.map((p) => p.id), e.target.checked)
                  }
                />
              </th>
              <th className="px-2 py-2.5 font-medium">Código (buscar imagen)</th>
              <th className="px-2 py-2.5 font-medium">Código a mostrar</th>
              <th className="px-2 py-2.5 font-medium">Producto</th>
              <th className="px-2 py-2.5 font-medium">Precio</th>
              <th className="px-2 py-2.5 font-medium">Precio antes</th>
              <th className="px-2 py-2.5 font-medium">Cuotas</th>
              <th className="px-2 py-2.5 font-medium text-center">Imagen</th>
              <th className="px-2 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => (
              <ProductRow
                key={product.id}
                product={product}
                onUpdate={onUpdateProduct}
                onDelete={onDeleteProduct}
                onToggleSelect={onToggleSelect}
              />
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && (
        <p className="text-center text-gray-500 text-sm py-2">
          No hay productos que coincidan con la búsqueda.
        </p>
      )}
    </Card>
  )
}
