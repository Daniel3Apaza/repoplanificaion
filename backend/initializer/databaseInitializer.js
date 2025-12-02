// backend/initializer/databaseInitializer.js
const db = require('../config/database');
const bcrypt = require('bcryptjs');

// Helpers
async function getUserIdByEmail(email) {
  const [rows] = await db.execute(
    'SELECT id FROM usuarios WHERE email = ?',
    [email]
  );
  if (!rows.length) {
    throw new Error(`No se encontró usuario con email: ${email}`);
  }
  return rows[0].id;
}

async function getMateriaIdByNombreYDocente(nombre, docenteId) {
  const [rows] = await db.execute(
    'SELECT id FROM materias WHERE nombre = ? AND docente_id = ?',
    [nombre, docenteId]
  );
  if (!rows.length) {
    throw new Error(
      `No se encontró materia "${nombre}" para docente_id=${docenteId}`
    );
  }
  return rows[0].id;
}

async function getCuentaIdByCodigo(codigo) {
  const [rows] = await db.execute(
    'SELECT id FROM plan_cuentas WHERE codigo = ?',
    [codigo]
  );
  if (!rows.length) {
    throw new Error(`No se encontró cuenta con código: ${codigo}`);
  }
  return rows[0].id;
}

async function inicializarBaseDatos() {
  try {
    console.log('Inicializando base de datos...');

    // =========================
    // TABLA USUARIOS
    // =========================
    await db.execute(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nombre VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        rol ENUM('admin', 'docente', 'estudiante') NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Tabla usuarios creada');

    // asegurar columna 'activo' para soft-delete
    try {
      const [colsActivo] = await db.execute(
        "SHOW COLUMNS FROM usuarios LIKE 'activo'"
      );
      if (colsActivo.length === 0) {
        await db.execute(`
          ALTER TABLE usuarios
          ADD COLUMN activo TINYINT(1) NOT NULL DEFAULT 1 AFTER rol
        `);
        console.log('✓ Columna activo agregada a usuarios');
      }
    } catch (e) {
      console.log('Nota: no se pudo asegurar columna activo:', e.message);
    }

    // =========================
    // TABLA MATERIAS
    // =========================
    await db.execute(`
      CREATE TABLE IF NOT EXISTS materias (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nombre VARCHAR(255) NOT NULL,
        horario VARCHAR(255) NOT NULL,
        docente_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (docente_id) REFERENCES usuarios(id) ON DELETE CASCADE
      )
    `);
    console.log('✓ Tabla materias creada');

    // =========================
    // TABLA ESTUDIANTE_MATERIA
    // =========================
    await db.execute(`
      CREATE TABLE IF NOT EXISTS estudiante_materia (
        id INT AUTO_INCREMENT PRIMARY KEY,
        estudiante_id INT NOT NULL,
        materia_id INT NOT NULL,
        fecha_matricula TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_matricula (estudiante_id, materia_id),
        FOREIGN KEY (estudiante_id) REFERENCES usuarios(id) ON DELETE CASCADE,
        FOREIGN KEY (materia_id) REFERENCES materias(id) ON DELETE CASCADE
      )
    `);
    console.log('✓ Tabla estudiante_materia creada');

    // =========================
    // TABLA PAGOS
    // =========================
    await db.execute(`
      CREATE TABLE IF NOT EXISTS pagos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tipo_pago ENUM('estudiante', 'administrativo') NOT NULL DEFAULT 'estudiante',
        estudiante_id INT NULL,
        materia_id INT NULL,
        docente_id INT NULL,
        monto DECIMAL(10, 2) NOT NULL,
        porcentaje INT NULL,
        descripcion VARCHAR(500) NULL,
        categoria VARCHAR(100) NULL,
        fecha_pago TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (estudiante_id) REFERENCES usuarios(id) ON DELETE CASCADE,
        FOREIGN KEY (materia_id) REFERENCES materias(id) ON DELETE CASCADE,
        FOREIGN KEY (docente_id) REFERENCES usuarios(id) ON DELETE CASCADE
      )
    `);
    console.log('✓ Tabla pagos creada');

    // =========================
    // TABLAS CONTABILIDAD
    // =========================

    // PLAN DE CUENTAS
    await db.execute(`
      CREATE TABLE IF NOT EXISTS plan_cuentas (
        id INT AUTO_INCREMENT PRIMARY KEY,
        codigo VARCHAR(20) NOT NULL UNIQUE,
        nombre VARCHAR(255) NOT NULL,
        tipo ENUM('activo','pasivo','patrimonio','ingreso','gasto','orden') NOT NULL,
        nivel INT NOT NULL DEFAULT 1,
        cuenta_padre_id INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (cuenta_padre_id) REFERENCES plan_cuentas(id) ON DELETE SET NULL
      )
    `);
    console.log('✓ Tabla plan_cuentas creada');

    // ASIENTOS (cabecera del libro diario)
    await db.execute(`
      CREATE TABLE IF NOT EXISTS asientos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        fecha DATE NOT NULL,
        descripcion VARCHAR(500) NULL,
        referencia VARCHAR(100) NULL,   -- opcional: nro doc, factura, pago_id, etc.
        created_by INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES usuarios(id) ON DELETE SET NULL
      )
    `);
    console.log('✓ Tabla asientos creada');

    // DETALLE DEL ASIENTO (debe/haber por cuenta)
    await db.execute(`
      CREATE TABLE IF NOT EXISTS asiento_detalle (
        id INT AUTO_INCREMENT PRIMARY KEY,
        asiento_id INT NOT NULL,
        cuenta_id INT NOT NULL,
        debe DECIMAL(10,2) NOT NULL DEFAULT 0,
        haber DECIMAL(10,2) NOT NULL DEFAULT 0,
        FOREIGN KEY (asiento_id) REFERENCES asientos(id) ON DELETE CASCADE,
        FOREIGN KEY (cuenta_id) REFERENCES plan_cuentas(id) ON DELETE RESTRICT
      )
    `);
    console.log('✓ Tabla asiento_detalle creada');

    // =========================
    // Ajustes defensivos de columnas en pagos
    // =========================
    try {
      const [columns] = await db.execute(
        "SHOW COLUMNS FROM pagos LIKE 'tipo_pago'"
      );
      if (columns.length === 0) {
        await db.execute(`
          ALTER TABLE pagos 
          ADD COLUMN tipo_pago ENUM('estudiante', 'administrativo')
          NOT NULL DEFAULT 'estudiante' AFTER id
        `);
      }

      await db.execute(
        `ALTER TABLE pagos MODIFY COLUMN estudiante_id INT NULL`
      );
      await db.execute(
        `ALTER TABLE pagos MODIFY COLUMN materia_id INT NULL`
      );
      await db.execute(
        `ALTER TABLE pagos MODIFY COLUMN porcentaje INT NULL`
      );

      const [docenteColumns] = await db.execute(
        "SHOW COLUMNS FROM pagos LIKE 'docente_id'"
      );
      if (docenteColumns.length === 0) {
        await db.execute(`
          ALTER TABLE pagos
          ADD COLUMN docente_id INT NULL AFTER materia_id
        `);
        try {
          await db.execute(`
            ALTER TABLE pagos 
            ADD CONSTRAINT fk_docente_pago
            FOREIGN KEY (docente_id) REFERENCES usuarios(id) ON DELETE CASCADE
          `);
        } catch (fkError) {
          // si ya existe la FK, lo ignoramos
        }
      }

      const [descColumns] = await db.execute(
        "SHOW COLUMNS FROM pagos LIKE 'descripcion'"
      );
      if (descColumns.length === 0) {
        await db.execute(`
          ALTER TABLE pagos
          ADD COLUMN descripcion VARCHAR(500) NULL AFTER porcentaje
        `);
      }

      const [catColumns] = await db.execute(
        "SHOW COLUMNS FROM pagos LIKE 'categoria'"
      );
      if (catColumns.length === 0) {
        await db.execute(`
          ALTER TABLE pagos
          ADD COLUMN categoria VARCHAR(100) NULL AFTER descripcion
        `);
      }

      console.log('✓ Tabla pagos actualizada con nuevos campos');
    } catch (error) {
      console.log(
        'Nota: Error al actualizar tabla pagos:',
        error.message
      );
    }

    // =========================
    // USUARIO ADMIN POR DEFECTO
    // =========================
    const [existingAdmin] = await db.execute(
      'SELECT * FROM usuarios WHERE email = ?',
      ['admin@admin.com']
    );

    if (existingAdmin.length === 0) {
      const hashedPassword = await bcrypt.hash('Admin123!', 10);
      await db.execute(
        'INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)',
        ['Administrador', 'admin@admin.com', hashedPassword, 'admin']
      );
      console.log(
        '✓ Usuario admin creado (admin@admin.com / Admin123!)'
      );
    } else {
      console.log('✓ Usuario admin ya existe');
    }

    // =========================
    // SEED: DOCENTES Y ESTUDIANTES
    // =========================
    const usuariosSeed = [
      // Docentes
      {
        nombre: 'Jose Carlos',
        email: 'jc@instituto.edu',
        rol: 'docente',
        passwordPlano: 'Docente123!'
      },
      {
        nombre: 'Hugo Molina',
        email: 'molina@instituto.edu',
        rol: 'docente',
        passwordPlano: 'Docente123!'
      },
      {
        nombre: 'Rodnie Montaño',
        email: 'rodnie@instituto.edu',
        rol: 'docente',
        passwordPlano: 'Docente123!'
      },
      {
        nombre: 'María Cruz',
        email: 'cruz@instituto.edu',
        rol: 'docente',
        passwordPlano: 'Docente123!'
      },

      // Estudiantes
      {
        nombre: 'Ana Estudiante',
        email: 'ana@instituto.edu',
        rol: 'estudiante',
        passwordPlano: 'Estudiante123!'
      },
      {
        nombre: 'Carlos Pérez',
        email: 'carlos@instituto.edu',
        rol: 'estudiante',
        passwordPlano: 'Estudiante123!'
      },
      {
        nombre: 'María López',
        email: 'maria@instituto.edu',
        rol: 'estudiante',
        passwordPlano: 'Estudiante123!'
      },
      {
        nombre: 'Juan Torres',
        email: 'juan@instituto.edu',
        rol: 'estudiante',
        passwordPlano: 'Estudiante123!'
      },
      {
        nombre: 'Lucía Fernández',
        email: 'lucia@instituto.edu',
        rol: 'estudiante',
        passwordPlano: 'Estudiante123!'
      },
      {
        nombre: 'Pedro Ramírez',
        email: 'pedro@instituto.edu',
        rol: 'estudiante',
        passwordPlano: 'Estudiante123!'
      }
    ];

    for (const u of usuariosSeed) {
      const [existe] = await db.execute(
        'SELECT id FROM usuarios WHERE email = ?',
        [u.email]
      );

      if (!existe.length) {
        const hashed = await bcrypt.hash(u.passwordPlano, 10);
        await db.execute(
          'INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)',
          [u.nombre, u.email, hashed, u.rol]
        );
        console.log(`✓ Usuario creado: ${u.email} (${u.rol})`);
      } else {
        console.log(`↷ Usuario ya existe, se omite: ${u.email}`);
      }
    }

    // =========================
    // SEED: MATERIAS
    // =========================
    const materiasSeed = [
      {
        nombre: 'Base de Datos I',
        horario: 'Lunes y Miércoles 08:00 - 09:30',
        docenteEmail: 'jc@instituto.edu'
      },
      {
        nombre: 'Programación Web',
        horario: 'Martes y Jueves 10:00 - 11:30',
        docenteEmail: 'molina@instituto.edu'
      },
      {
        nombre: 'Algoritmos y Estructuras de Datos',
        horario: 'Viernes 08:00 - 11:00',
        docenteEmail: 'rodnie@instituto.edu'
      },
      {
        nombre: 'Ingeniería de Software',
        horario: 'Lunes y Miércoles 18:30 - 20:00',
        docenteEmail: 'cruz@instituto.edu'
      },
      {
        nombre: 'Sistemas Operativos',
        horario: 'Sábado 08:00 - 12:00',
        docenteEmail: 'jc@instituto.edu'
      }
    ];

    for (const m of materiasSeed) {
      const docenteId = await getUserIdByEmail(m.docenteEmail);

      const [existeMat] = await db.execute(
        'SELECT id FROM materias WHERE nombre = ? AND docente_id = ?',
        [m.nombre, docenteId]
      );

      if (!existeMat.length) {
        await db.execute(
          'INSERT INTO materias (nombre, horario, docente_id) VALUES (?, ?, ?)',
          [m.nombre, m.horario, docenteId]
        );
        console.log(`✓ Materia creada: ${m.nombre} (${m.docenteEmail})`);
      } else {
        console.log(
          `↷ Materia ya existe, se omite: ${m.nombre} (${m.docenteEmail})`
        );
      }
    }

    // =========================
    // SEED: MATRÍCULAS
    // =========================
    const matriculasSeed = [
      // Ana
      {
        estudianteEmail: 'ana@instituto.edu',
        materiaNombre: 'Base de Datos I',
        docenteEmail: 'jc@instituto.edu'
      },
      {
        estudianteEmail: 'ana@instituto.edu',
        materiaNombre: 'Programación Web',
        docenteEmail: 'molina@instituto.edu'
      },

      // Carlos
      {
        estudianteEmail: 'carlos@instituto.edu',
        materiaNombre: 'Base de Datos I',
        docenteEmail: 'jc@instituto.edu'
      },
      {
        estudianteEmail: 'carlos@instituto.edu',
        materiaNombre: 'Algoritmos y Estructuras de Datos',
        docenteEmail: 'rodnie@instituto.edu'
      },

      // María
      {
        estudianteEmail: 'maria@instituto.edu',
        materiaNombre: 'Programación Web',
        docenteEmail: 'molina@instituto.edu'
      },
      {
        estudianteEmail: 'maria@instituto.edu',
        materiaNombre: 'Ingeniería de Software',
        docenteEmail: 'cruz@instituto.edu'
      },

      // Juan
      {
        estudianteEmail: 'juan@instituto.edu',
        materiaNombre: 'Base de Datos I',
        docenteEmail: 'jc@instituto.edu'
      },
      {
        estudianteEmail: 'juan@instituto.edu',
        materiaNombre: 'Sistemas Operativos',
        docenteEmail: 'jc@instituto.edu'
      },

      // Lucía
      {
        estudianteEmail: 'lucia@instituto.edu',
        materiaNombre: 'Ingeniería de Software',
        docenteEmail: 'cruz@instituto.edu'
      },
      {
        estudianteEmail: 'lucia@instituto.edu',
        materiaNombre: 'Algoritmos y Estructuras de Datos',
        docenteEmail: 'rodnie@instituto.edu'
      },

      // Pedro
      {
        estudianteEmail: 'pedro@instituto.edu',
        materiaNombre: 'Programación Web',
        docenteEmail: 'molina@instituto.edu'
      },
      {
        estudianteEmail: 'pedro@instituto.edu',
        materiaNombre: 'Sistemas Operativos',
        docenteEmail: 'jc@instituto.edu'
      }
    ];

    for (const mat of matriculasSeed) {
      const estudianteId = await getUserIdByEmail(mat.estudianteEmail);
      const docenteId = await getUserIdByEmail(mat.docenteEmail);
      const materiaId = await getMateriaIdByNombreYDocente(
        mat.materiaNombre,
        docenteId
      );

      await db.execute(
        `
        INSERT IGNORE INTO estudiante_materia (estudiante_id, materia_id)
        VALUES (?, ?)
      `,
        [estudianteId, materiaId]
      );
      console.log(
        `✓ Matrícula creada/asegurada: ${mat.estudianteEmail} -> ${mat.materiaNombre}`
      );
    }

    // =========================
    // SEED: PAGOS ESTUDIANTES
    // =========================
    const pagosEstudiantesSeed = [
      {
        estudianteEmail: 'ana@instituto.edu',
        materiaNombre: 'Base de Datos I',
        docenteEmail: 'jc@instituto.edu',
        categoria: 'Matrícula',
        descripcion: 'Pago completo de la materia Base de Datos I',
        monto: 350.0,
        estado: 'pagado'
      },
      {
        estudianteEmail: 'ana@instituto.edu',
        materiaNombre: 'Programación Web',
        docenteEmail: 'molina@instituto.edu',
        categoria: 'Matrícula',
        descripcion: 'Pago completo de la materia Programación Web',
        monto: 400.0,
        estado: 'pagado'
      },
      {
        estudianteEmail: 'carlos@instituto.edu',
        materiaNombre: 'Base de Datos I',
        docenteEmail: 'jc@instituto.edu',
        categoria: 'Matrícula',
        descripcion: 'Pago parcial de la materia Base de Datos I',
        monto: 200.0,
        estado: 'parcial'
      },
      {
        estudianteEmail: 'maria@instituto.edu',
        materiaNombre: 'Programación Web',
        docenteEmail: 'molina@instituto.edu',
        categoria: 'Matrícula',
        descripcion: 'Pago vencido de la materia Programación Web',
        monto: 400.0,
        estado: 'vencido'
      },
      {
        estudianteEmail: 'juan@instituto.edu',
        materiaNombre: 'Sistemas Operativos',
        docenteEmail: 'jc@instituto.edu',
        categoria: 'Matrícula',
        descripcion: 'Pago completo de la materia Sistemas Operativos',
        monto: 500.0,
        estado: 'pagado'
      },
      {
        estudianteEmail: 'lucia@instituto.edu',
        materiaNombre: 'Ingeniería de Software',
        docenteEmail: 'cruz@instituto.edu',
        categoria: 'Matrícula',
        descripcion: 'Pago parcial de la materia Ingeniería de Software',
        monto: 250.0,
        estado: 'parcial'
      },
      {
        estudianteEmail: 'pedro@instituto.edu',
        materiaNombre: 'Programación Web',
        docenteEmail: 'molina@instituto.edu',
        categoria: 'Matrícula',
        descripcion: 'Pago completo de la materia Programación Web',
        monto: 400.0,
        estado: 'pagado'
      }
    ];

    for (const p of pagosEstudiantesSeed) {
      const estudianteId = await getUserIdByEmail(p.estudianteEmail);
      const docenteId = await getUserIdByEmail(p.docenteEmail);
      const materiaId = await getMateriaIdByNombreYDocente(
        p.materiaNombre,
        docenteId
      );

      const [existePago] = await db.execute(
        `
        SELECT id FROM pagos
        WHERE tipo_pago = 'estudiante'
          AND estudiante_id = ?
          AND materia_id = ?
          AND categoria = ?
          AND descripcion = ?
      `,
        [estudianteId, materiaId, p.categoria, p.descripcion]
      );

      if (!existePago.length) {
        await db.execute(
          `
          INSERT INTO pagos (
            tipo_pago,
            estudiante_id,
            materia_id,
            docente_id,
            monto,
            porcentaje,
            descripcion,
            categoria
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
          [
            'estudiante',
            estudianteId,
            materiaId,
            docenteId,
            p.monto,
            null,
            p.descripcion,
            p.categoria
          ]
        );
        console.log(
          `✓ Pago estudiante creado: ${p.estudianteEmail} - ${p.materiaNombre} (${p.estado})`
        );
      } else {
        console.log(
          `↷ Pago estudiante ya existe: ${p.estudianteEmail} - ${p.materiaNombre}`
        );
      }
    }

    // =========================
    // SEED: PAGOS ADMINISTRATIVOS (SUELDOS)
    // =========================
    const pagosAdministrativosSeed = [
      {
        docenteEmail: 'jc@instituto.edu',
        categoria: 'Honorarios',
        descripcion: 'Pago de honorarios mensuales',
        monto: 2000.0,
        porcentaje: 60
      },
      {
        docenteEmail: 'molina@instituto.edu',
        categoria: 'Honorarios',
        descripcion: 'Pago de honorarios mensuales',
        monto: 2100.0,
        porcentaje: 60
      },
      {
        docenteEmail: 'rodnie@instituto.edu',
        categoria: 'Honorarios',
        descripcion: 'Pago de honorarios mensuales',
        monto: 2200.0,
        porcentaje: 60
      },
      {
        docenteEmail: 'cruz@instituto.edu',
        categoria: 'Honorarios',
        descripcion: 'Pago de honorarios mensuales',
        monto: 2300.0,
        porcentaje: 60
      }
    ];

    for (const p of pagosAdministrativosSeed) {
      const docenteId = await getUserIdByEmail(p.docenteEmail);

      const [existePagoAdm] = await db.execute(
        `
        SELECT id FROM pagos
        WHERE tipo_pago = 'administrativo'
          AND docente_id = ?
          AND categoria = ?
          AND descripcion = ?
      `,
        [docenteId, p.categoria, p.descripcion]
      );

      if (!existePagoAdm.length) {
        await db.execute(
          `
          INSERT INTO pagos (
            tipo_pago,
            estudiante_id,
            materia_id,
            docente_id,
            monto,
            porcentaje,
            descripcion,
            categoria
          ) VALUES ('administrativo', NULL, NULL, ?, ?, ?, ?, ?)
        `,
          [docenteId, p.monto, p.porcentaje, p.descripcion, p.categoria]
        );
        console.log(
          `✓ Pago administrativo creado: ${p.docenteEmail} - ${p.categoria}`
        );
      } else {
        console.log(
          `↷ Pago administrativo ya existe: ${p.docenteEmail} - ${p.categoria}`
        );
      }
    }

    // =========================
    // SEED: PLAN DE CUENTAS BÁSICO
    // =========================
    const planCuentasSeed = [
      // Nivel 1
      { codigo: '1', nombre: 'ACTIVO', tipo: 'activo', nivel: 1, padre: null },
      { codigo: '2', nombre: 'PASIVO', tipo: 'pasivo', nivel: 1, padre: null },
      {
        codigo: '3',
        nombre: 'PATRIMONIO',
        tipo: 'patrimonio',
        nivel: 1,
        padre: null
      },
      { codigo: '4', nombre: 'INGRESOS', tipo: 'ingreso', nivel: 1, padre: null },
      { codigo: '5', nombre: 'GASTOS', tipo: 'gasto', nivel: 1, padre: null },

      // Nivel 2 y 3
      {
        codigo: '1.1',
        nombre: 'ACTIVO CORRIENTE',
        tipo: 'activo',
        nivel: 2,
        padre: '1'
      },
      {
        codigo: '1.1.1',
        nombre: 'Caja',
        tipo: 'activo',
        nivel: 3,
        padre: '1.1'
      },
      {
        codigo: '1.1.2',
        nombre: 'Bancos',
        tipo: 'activo',
        nivel: 3,
        padre: '1.1'
      },
      {
        codigo: '1.2',
        nombre: 'ACTIVO NO CORRIENTE',
        tipo: 'activo',
        nivel: 2,
        padre: '1'
      },
      {
        codigo: '2.1',
        nombre: 'PASIVO CORRIENTE',
        tipo: 'pasivo',
        nivel: 2,
        padre: '2'
      },
      {
        codigo: '2.1.1',
        nombre: 'Cuentas por pagar',
        tipo: 'pasivo',
        nivel: 3,
        padre: '2.1'
      },
      {
        codigo: '4.1.1',
        nombre: 'Ingresos por matrículas',
        tipo: 'ingreso',
        nivel: 3,
        padre: '4'
      },
      {
        codigo: '5.1.1',
        nombre: 'Gasto salarios docentes',
        tipo: 'gasto',
        nivel: 3,
        padre: '5'
      }
    ];

    for (const c of planCuentasSeed) {
      const [existeCuenta] = await db.execute(
        'SELECT id FROM plan_cuentas WHERE codigo = ?',
        [c.codigo]
      );
      if (!existeCuenta.length) {
        let cuentaPadreId = null;
        if (c.padre) {
          try {
            cuentaPadreId = await getCuentaIdByCodigo(c.padre);
          } catch (_) {
            cuentaPadreId = null;
          }
        }
        await db.execute(
          `
          INSERT INTO plan_cuentas (codigo, nombre, tipo, nivel, cuenta_padre_id)
          VALUES (?, ?, ?, ?, ?)
        `,
          [c.codigo, c.nombre, c.tipo, c.nivel, cuentaPadreId]
        );
        console.log(`✓ Cuenta contable creada: ${c.codigo} - ${c.nombre}`);
      } else {
        console.log(`↷ Cuenta contable ya existe: ${c.codigo}`);
      }
    }

    console.log('Base de datos inicializada y poblada correctamente');
  } catch (error) {
    console.error('Error al inicializar la base de datos:', error);
    throw error;
  }
}

module.exports = inicializarBaseDatos;
