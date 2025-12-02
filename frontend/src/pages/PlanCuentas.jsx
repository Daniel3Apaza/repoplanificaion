import React from "react";
import Navbar from "../components/Navbar";

const PlanCuentas = () => {
  // Datos estáticos de ejemplo
  const cuentas = [
    { codigo: "1", nombre: "ACTIVO", tipo: "activo", nivel: 1 },
    { codigo: "1.1", nombre: "ACTIVO CORRIENTE", tipo: "activo", nivel: 2 },
    { codigo: "1.1.1", nombre: "Caja", tipo: "activo", nivel: 3 },
    { codigo: "1.1.2", nombre: "Bancos", tipo: "activo", nivel: 3 },
    { codigo: "1.2", nombre: "ACTIVO NO CORRIENTE", tipo: "activo", nivel: 2 },
    { codigo: "2", nombre: "PASIVO", tipo: "pasivo", nivel: 1 },
    { codigo: "2.1", nombre: "PASIVO CORRIENTE", tipo: "pasivo", nivel: 2 },
    { codigo: "2.1.1", nombre: "Cuentas por pagar", tipo: "pasivo", nivel: 3 },
    { codigo: "3", nombre: "PATRIMONIO", tipo: "patrimonio", nivel: 1 },
    { codigo: "4", nombre: "INGRESOS", tipo: "ingreso", nivel: 1 },
    { codigo: "4.1.1", nombre: "Ingresos por matrículas", tipo: "ingreso", nivel: 3 },
    { codigo: "5", nombre: "GASTOS", tipo: "gasto", nivel: 1 },
    { codigo: "5.1.1", nombre: "Gasto salarios docentes", tipo: "gasto", nivel: 3 },
  ];

  return (
    <div>
      <Navbar />
      <div className="container mt-4">
        <div className="card shadow-sm">
          <div className="card-header bg-transparent d-flex justify-content-between align-items-center">
            <div>
              <h2 className="h5 mb-0 text-brand">Plan de Cuentas</h2>
              <small className="text-muted">
                Catálogo contable utilizado por el sistema institucional
              </small>
            </div>
          </div>

          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Código</th>
                    <th>Nombre</th>
                    <th>Tipo</th>
                    <th>Nivel</th>
                  </tr>
                </thead>
                <tbody>
                  {cuentas.map((c) => (
                    <tr key={c.codigo}>
                      <td className="text-monospace">{c.codigo}</td>
                      <td>{c.nombre}</td>
                      <td>
                        <span className="badge bg-secondary text-capitalize">
                          {c.tipo}
                        </span>
                      </td>
                      <td>{c.nivel}</td>
                    </tr>
                  ))}
                  {cuentas.length === 0 && (
                    <tr>
                      <td colSpan="4" className="text-center text-muted py-4">
                        No hay cuentas definidas.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="text-muted small mb-0">
              * Por ahora estos datos son estáticos de ejemplo. En una siguiente
              versión se pueden leer directamente desde la tabla
              <code> plan_cuentas </code> del backend.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlanCuentas;
