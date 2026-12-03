export default function KpiCard({ etiqueta, valor, icono }) {
  return (
    <div className="card flex items-center gap-4">
      <span className="text-3xl">{icono}</span>
      <div>
        <p className="font-display text-3xl font-semibold leading-none text-rosa-800">
          {valor}
        </p>
        <p className="mt-1 text-xs uppercase tracking-wide text-tinta/50">
          {etiqueta}
        </p>
      </div>
    </div>
  );
}
