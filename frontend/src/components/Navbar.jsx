// src/components/Navbar.jsx
import React, { useContext, useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

const Navbar = () => {
  const { usuario, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const roleBadge = (rol) => {
    if (!rol) return null;
    const map = {
      admin: "bg-danger",
      estudiante: "bg-success",
      docente: "bg-info",
    };
    return (
      <span className={`badge ${map[rol] || "bg-primary"} ms-2`}>{rol}</span>
    );
  };

  const [openProfile, setOpenProfile] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setOpenProfile(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const initials = (name = "") =>
    name
      .split(" ")
      .map((s) => s.charAt(0))
      .join("")
      .slice(0, 2)
      .toUpperCase() || "IN";

  return (
    <nav
      className="navbar navbar-expand-lg shadow-sm"
      style={{
        background:
          "linear-gradient(90deg, var(--brand-light), var(--brand-mid))",
      }}
    >
      <div className="container-fluid">
        <Link
          className="navbar-brand d-flex align-items-center"
          to="/dashboard"
          style={{ textDecoration: "none" }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 8,
              background:
                "linear-gradient(90deg, var(--brand-mid), var(--brand-dark))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              fontWeight: 800,
              marginRight: 10,
              boxShadow: "0 4px 14px rgba(11,102,214,0.12)",
            }}
          >
            IT
          </div>
          <div style={{ lineHeight: 1 }}>
            <div className="fw-bold text-white" style={{ letterSpacing: 0.3 }}>
              Innova{" "}
              <span className="text-dark" style={{ opacity: 0.9 }}>
                Tech
              </span>
            </div>
            <small className="text-white-50">Sistema Institucional</small>
          </div>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarMenu"
          aria-controls="navbarMenu"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarMenu">
          <ul className="navbar-nav me-3">
            <li className="nav-item">
              <Link className="nav-link text-white" to="/dashboard">
                Dashboard
              </Link>
            </li>

            {usuario?.rol === "admin" && (
              <li className="nav-item">
                <Link className="nav-link text-white" to="/usuarios">
                  Usuarios
                </Link>
              </li>
            )}

            <li className="nav-item">
              <Link className="nav-link text-white" to="/materias">
                Materias
              </Link>
            </li>

            {usuario?.rol === "estudiante" && (
              <li className="nav-item">
                <Link className="nav-link text-white" to="/mis-materias">
                  Mis Materias
                </Link>
              </li>
            )}

            <li className="nav-item">
              <Link className="nav-link text-white" to="/pagos">
                Pagos
              </Link>
            </li>

            {(usuario?.rol === "docente" || usuario?.rol === "admin") && (
              <li className="nav-item">
                <Link className="nav-link text-white" to="/salarios">
                  Salarios
                </Link>
              </li>
            )}

            {(usuario?.rol === "estudiante" || usuario?.rol === "admin") && (
              <li className="nav-item">
                <Link className="nav-link text-white" to="/factura">
                  Facturación
                </Link>
              </li>
            )}

            {/* NUEVO: Módulo Contabilidad (solo admin) */}
            {usuario?.rol === "admin" && (
              <li className="nav-item dropdown">
                <button
                  className="nav-link dropdown-toggle text-white btn btn-link"
                  id="contabilidadDropdown"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                  type="button"
                  style={{ textDecoration: "none" }}
                >
                  Contabilidad
                </button>
                <ul
                  className="dropdown-menu"
                  aria-labelledby="contabilidadDropdown"
                >
                  <li>
                    <Link className="dropdown-item" to="/plan-cuentas">
                      Plan de cuentas
                    </Link>
                  </li>
                  <li>
                    <Link className="dropdown-item" to="/libro-diario">
                      Libro diario
                    </Link>
                  </li>
                  <li>
                    <Link className="dropdown-item" to="/libro-mayor">
                      Libro mayor
                    </Link>
                  </li>
                  <li>
                    <Link className="dropdown-item" to="/balance-general">
                      Balance general
                    </Link>
                  </li>
                  <li>
                    <Link className="dropdown-item" to="/estado-resultado">
                      Estado de resultado
                    </Link>
                  </li>
                </ul>
              </li>
            )}
          </ul>

          <form
            className="d-none d-md-flex ms-auto me-3"
            role="search"
            onSubmit={(e) => e.preventDefault()}
          >
            <div className="input-group">
              <input
                className="form-control form-control-sm"
                type="search"
                placeholder="Buscar..."
                aria-label="Buscar"
                style={{ minWidth: 220 }}
              />
              <button className="btn btn-sm btn-outline-light" type="submit">
                Buscar
              </button>
            </div>
          </form>

          <div className="d-flex align-items-center" ref={profileRef}>
            <button
              className="btn btn-sm d-flex align-items-center"
              onClick={() => setOpenProfile((s) => !s)}
              aria-haspopup="true"
              aria-expanded={openProfile}
              style={{
                background: "rgba(255,255,255,0.12)",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "#fff",
                padding: "6px 8px",
                borderRadius: 8,
                minWidth: 42,
                justifyContent: "center",
              }}
              title="Perfil"
            >
              <span style={{ fontWeight: 700, marginRight: 8 }}>
                {initials(usuario?.nombre)}
              </span>
            </button>

            {openProfile && (
              <div
                className="shadow-sm"
                style={{
                  position: "absolute",
                  right: 16,
                  top: "64px",
                  width: 220,
                  background: "#fff",
                  color: "#222",
                  borderRadius: 8,
                  padding: 12,
                  zIndex: 1200,
                }}
              >
                <div className="d-flex align-items-start">
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 8,
                      background:
                        "linear-gradient(90deg,var(--brand-mid),var(--brand-dark))",
                      color: "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                      marginRight: 10,
                    }}
                  >
                    {initials(usuario?.nombre)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="fw-semibold">
                      {usuario?.nombre || "Invitado"}
                    </div>
                    <div className="small text-muted">
                      {usuario?.email || "Sin correo"}
                    </div>
                    <div className="mt-1">{roleBadge(usuario?.rol)}</div>
                  </div>
                </div>

                <hr style={{ margin: "10px 0" }} />

                <div className="d-grid">
                  <button
                    className="btn btn-outline-secondary btn-sm mb-2"
                    onClick={() => {
                      setOpenProfile(false);
                      navigate("/perfil");
                    }}
                  >
                    Ver perfil
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={handleLogout}
                  >
                    Salir
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
