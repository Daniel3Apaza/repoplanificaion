import React, { useState } from "react";
import Navbar from "../components/Navbar";

const LibroDiario = () => {
  // Rangos de fechas solo decorativos (no filtran aún)
  const [fechaInicio, setFechaInicio] = useState("2024-11-01");
  const [fechaFin, setFechaFin] = useState("2024-11-30");

  // Asientos contables de ejemplo
  const asientos = [
    {
      id: 1,
      fecha: "2024-11-05",
      referencia: "PAGO-001",
      descripcion: "Cobro matrícula Ana Estudiante - Base de Datos I",
      detalles: [
        {
          cuenta: "1.1.1 Caja",
          debe: 350.0,
          haber: 0,
        },
        {
          cuenta: "4.1.1 Ingresos por matrículas",
          debe: 0,
          haber: 350.0,
        },
      ],
    },
    {
      id: 2,
      fecha: "2024-11-08",
      referencia: "PAGO-002",
      descripcion: "Pago parcial matrícula Carlos Pérez - Base de Datos I",
      detalles: [
        {
          cuenta: "1.1.1 Caja",
          debe: 200.0,
          haber: 0,
        },
        {
          cuenta: "4.1.1 Ingresos por matrículas",
          debe: 0,
          haber: 200.0,
        },
      ],
    },
    {
      id: 3,
      fecha: "2024-11-10",
      referencia: "NOMINA-001",
      descripcion: "Pago de salario mensual docente Jose Carlos",
      detalles: [
        {
          cuenta: "5.1.1 Gasto salarios docentes",
          debe: 2_000.0,
          haber: 0,
        },
        {
          cuenta: "1.1.2 Bancos",
          debe: 0,
          haber: 2_000.0,
        },
      ],
    },
  ];

  return (
    <div>
      <Navbar />
      <div className="container mt-4">
        <div className="card shadow-sm">
          <div className="card-header bg-transparent d-flex justify-content-between align-items-center">
            <div>
              <h2 className="h5 mb-0 text-brand">Libro Diario</h2>
              <small className="text-muted">
                Registro cronológico de asientos contables
              </small>
            </div>

            <div className="d-flex gap-2">
              <div className="d-flex align-items-center gap-2">
                <label className="form-label mb-0">Desde:</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  style={{ minWidth: 140 }}
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                />
              </div>
              <div className="d-flex align-items-center gap-2">
                <label className="form-label mb-0">Hasta:</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  style={{ minWidth: 140 }}
                  value={fechaFin}
                  onChange={(e) => setFechaFin(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="card-body">
            {asientos.map((a) => (
              <div key={a.id} className="mb-4 border rounded">
                <div className="px-3 py-2 bg-light d-flex justify-content-between">
                  <div>
                    <strong>{a.fecha}</strong> — {a.referencia}
                  </div>
                  <small className="text-muted">{a.descripcion}</small>
                </div>
                <div className="table-responsive">
                  <table className="table table-sm mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Cuenta</th>
                        <th className="text-end">Debe</th>
                        <th className="text-end">Haber</th>
                      </tr>
                    </thead>
                    <tbody>
                      {a.detalles.map((d, idx) => (
                        <tr key={idx}>
                          <td>{d.cuenta}</td>
                          <td className="text-end">
                            {d.debe ? d.debe.toFixed(2) : "-"}
                          </td>
                          <td className="text-end">
                            {d.haber ? d.haber.toFixed(2) : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}

            {asientos.length === 0 && (
              <p className="text-muted text-center mb-0">
                No hay asientos registrados en el rango indicado.
              </p>
            )}

            <p className="text-muted small mb-0">
              * Vista demostrativa con datos fijos. En producción estos
              asientos se generan automáticamente al registrar pagos y salarios.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LibroDiario;
