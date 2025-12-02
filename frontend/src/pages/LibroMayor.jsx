import React from "react";
import Navbar from "../components/Navbar";

const LibroMayor = () => {
  // Ejemplo de mayor de la cuenta "Caja"
  const cuenta = {
    codigo: "1.1.1",
    nombre: "Caja",
  };

  const movimientos = [
    {
      fecha: "2024-11-05",
      referencia: "PAGO-001",
      descripcion: "Cobro matrícula Ana Estudiante",
      debe: 350.0,
      haber: 0,
    },
    {
      fecha: "2024-11-08",
      referencia: "PAGO-002",
      descripcion: "Cobro parcial matrícula Carlos Pérez",
      debe: 200.0,
      haber: 0,
    },
    {
      fecha: "2024-11-10",
      referencia: "NOMINA-001",
      descripcion: "Pago salarios docente Jose Carlos",
      debe: 0,
      haber: 2_000.0,
    },
    {
      fecha: "2024-11-15",
      referencia: "PAGO-003",
      descripcion: "Cobro matrícula Pedro Ramírez",
      debe: 400.0,
      haber: 0,
    },
  ];

  let saldoAcumulado = 0;
  const filasConSaldo = movimientos.map((m) => {
    saldoAcumulado += m.debe - m.haber;
    return { ...m, saldo: saldoAcumulado };
  });

  return (
    <div>
      <Navbar />
      <div className="container mt-4">
        <div className="card shadow-sm">
          <div className="card-header bg-transparent d-flex justify-content-between">
            <div>
              <h2 className="h5 mb-0 text-brand">Libro Mayor</h2>
              <small className="text-muted">
                Detalle de movimientos por cuenta (ejemplo)
              </small>
            </div>
            <div className="text-end">
              <div className="fw-bold">
                {cuenta.codigo} — {cuenta.nombre}
              </div>
              <small className="text-muted">
                Saldo final: {saldoAcumulado.toFixed(2)}
              </small>
            </div>
          </div>

          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Fecha</th>
                    <th>Ref.</th>
                    <th>Descripción</th>
                    <th className="text-end">Debe</th>
                    <th className="text-end">Haber</th>
                    <th className="text-end">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {filasConSaldo.map((m, idx) => (
                    <tr key={idx}>
                      <td>{m.fecha}</td>
                      <td>{m.referencia}</td>
                      <td>{m.descripcion}</td>
                      <td className="text-end">
                        {m.debe ? m.debe.toFixed(2) : "-"}
                      </td>
                      <td className="text-end">
                        {m.haber ? m.haber.toFixed(2) : "-"}
                      </td>
                      <td className="text-end">
                        {m.saldo.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  {filasConSaldo.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center text-muted py-4">
                        No hay movimientos para esta cuenta.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="text-muted small mb-0">
              * En producción se generaría un mayor por cada cuenta contable,
              agrupando los asientos del libro diario.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LibroMayor;
