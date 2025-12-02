import React from "react";
import Navbar from "../components/Navbar";

const EstadoResultado = () => {
  const ingresos = [
    { concepto: "Ingresos por matrículas", monto: 2_150.0 },
    { concepto: "Ingresos por certificados", monto: 350.0 },
  ];

  const gastos = [
    { concepto: "Sueldos docentes", monto: 2_000.0 },
    { concepto: "Servicios básicos", monto: 150.0 },
    { concepto: "Material de oficina", monto: 80.0 },
  ];

  const totalIngresos = ingresos.reduce((acc, i) => acc + i.monto, 0);
  const totalGastos = gastos.reduce((acc, g) => acc + g.monto, 0);
  const utilidadNeta = totalIngresos - totalGastos;

  return (
    <div>
      <Navbar />
      <div className="container mt-4">
        <div className="card shadow-sm">
          <div className="card-header bg-transparent">
            <h2 className="h5 mb-0 text-brand">Estado de Resultados</h2>
            <small className="text-muted">
              Ingresos, gastos y resultado del periodo (ejemplo)
            </small>
          </div>

          <div className="card-body">
            <div className="row">
              <div className="col-md-6 mb-3">
                <h6 className="text-uppercase text-muted">Ingresos</h6>
                <ul className="list-group">
                  {ingresos.map((i) => (
                    <li
                      key={i.concepto}
                      className="list-group-item d-flex justify-content-between"
                    >
                      <span>{i.concepto}</span>
                      <span>{i.monto.toFixed(2)}</span>
                    </li>
                  ))}
                  <li className="list-group-item d-flex justify-content-between fw-bold">
                    <span>Total ingresos</span>
                    <span>{totalIngresos.toFixed(2)}</span>
                  </li>
                </ul>
              </div>

              <div className="col-md-6 mb-3">
                <h6 className="text-uppercase text-muted">Gastos</h6>
                <ul className="list-group">
                  {gastos.map((g) => (
                    <li
                      key={g.concepto}
                      className="list-group-item d-flex justify-content-between"
                    >
                      <span>{g.concepto}</span>
                      <span>{g.monto.toFixed(2)}</span>
                    </li>
                  ))}
                  <li className="list-group-item d-flex justify-content-between fw-bold">
                    <span>Total gastos</span>
                    <span>{totalGastos.toFixed(2)}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div
              className={`alert ${
                utilidadNeta >= 0 ? "alert-success" : "alert-danger"
              } mb-0`}
            >
              <strong>
                {utilidadNeta >= 0 ? "Utilidad neta:" : "Pérdida neta:"}
              </strong>{" "}
              {utilidadNeta.toFixed(2)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EstadoResultado;
