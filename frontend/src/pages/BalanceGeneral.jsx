import React from "react";
import Navbar from "../components/Navbar";

const BalanceGeneral = () => {
  // Datos de ejemplo
  const activos = [
    { cuenta: "Caja", monto: 1500.0 },
    { cuenta: "Bancos", monto: 3000.0 },
    { cuenta: "Cuentas por cobrar estudiantes", monto: 800.0 },
  ];

  const pasivos = [
    { cuenta: "Cuentas por pagar proveedores", monto: 1200.0 },
    { cuenta: "Sueldos por pagar", monto: 600.0 },
  ];

  const patrimonio = [
    { cuenta: "Capital institucional", monto: 2500.0 },
    { cuenta: "Resultados acumulados", monto: 1000.0 },
  ];

  const totalActivos = activos.reduce((acc, a) => acc + a.monto, 0);
  const totalPasivos = pasivos.reduce((acc, p) => acc + p.monto, 0);
  const totalPatrimonio = patrimonio.reduce((acc, p) => acc + p.monto, 0);

  return (
    <div>
      <Navbar />
      <div className="container mt-4">
        <div className="card shadow-sm">
          <div className="card-header bg-transparent">
            <h2 className="h5 mb-0 text-brand">Balance General</h2>
            <small className="text-muted">
              Estado de situación financiera del Instituto (ejemplo)
            </small>
          </div>

          <div className="card-body">
            <div className="row">
              {/* Activos */}
              <div className="col-md-4 mb-3">
                <h6 className="text-uppercase text-muted">Activos</h6>
                <ul className="list-group mb-2">
                  {activos.map((a) => (
                    <li
                      key={a.cuenta}
                      className="list-group-item d-flex justify-content-between"
                    >
                      <span>{a.cuenta}</span>
                      <span>{a.monto.toFixed(2)}</span>
                    </li>
                  ))}
                  <li className="list-group-item d-flex justify-content-between fw-bold">
                    <span>Total Activos</span>
                    <span>{totalActivos.toFixed(2)}</span>
                  </li>
                </ul>
              </div>

              {/* Pasivos */}
              <div className="col-md-4 mb-3">
                <h6 className="text-uppercase text-muted">Pasivos</h6>
                <ul className="list-group mb-2">
                  {pasivos.map((p) => (
                    <li
                      key={p.cuenta}
                      className="list-group-item d-flex justify-content-between"
                    >
                      <span>{p.cuenta}</span>
                      <span>{p.monto.toFixed(2)}</span>
                    </li>
                  ))}
                  <li className="list-group-item d-flex justify-content-between fw-bold">
                    <span>Total Pasivos</span>
                    <span>{totalPasivos.toFixed(2)}</span>
                  </li>
                </ul>
              </div>

              {/* Patrimonio */}
              <div className="col-md-4 mb-3">
                <h6 className="text-uppercase text-muted">Patrimonio</h6>
                <ul className="list-group mb-2">
                  {patrimonio.map((p) => (
                    <li
                      key={p.cuenta}
                      className="list-group-item d-flex justify-content-between"
                    >
                      <span>{p.cuenta}</span>
                      <span>{p.monto.toFixed(2)}</span>
                    </li>
                  ))}
                  <li className="list-group-item d-flex justify-content-between fw-bold">
                    <span>Total Patrimonio</span>
                    <span>{totalPatrimonio.toFixed(2)}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="alert alert-info mt-2 mb-0">
              <strong>Comprobación (ejemplo):</strong>{" "}
              Activos = Pasivos + Patrimonio →{" "}
              {totalActivos.toFixed(2)} ={" "}
              {(totalPasivos + totalPatrimonio).toFixed(2)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BalanceGeneral;
