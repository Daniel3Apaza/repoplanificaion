1. Crear la base de datos en MySQL Workbench
Abre MySQL Workbench y genera una nueva base de datos ejecutando el siguiente comando:
CREATE DATABASE instituto;

2. Configurar el archivo .env del backend
Accede al archivo .env del backend y actualiza los valores con los datos de tu servidor MySQL.
Si aún no existe un archivo .env, créalo en la carpeta raíz del backend y coloca lo siguiente (quitando los #):
PORT=3006
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=root
DB_NAME=instituto
JWT_SECRET=instituto_jwt_secret_key_2024_secure

3. Instalar dependencias del backend y frontend
Abre una terminal dentro del backend y ejecuta:
npm install
En otra terminal, situada en la carpeta del frontend, ejecuta también:
npm install

4. Iniciar ambos servidores
Con las mismas terminales abiertas, ejecuta:
Backend:
npm start
Frontend:
npm run dev

5. Acceder al sistema
En tu navegador abre:
http://localhost:3000
Desde ahí ya puedes interactuar con el proyecto.

6. Inicialización automática de tablas y usuario administrador
El archivo initializer se encarga de crear las tablas y generar un usuario administrador por defecto:
Correo: admin@admin.com
Contraseña: Admin123!
Con estas credenciales puedes iniciar sesión.
Roles y funcionalidades disponibles
Administrador
Crear usuarios tipo estudiante y docente
Gestionar materias
Registrar pagos y consultar el módulo contable
Docente
Crear materias
Ver qué estudiantes realizaron pagos sobre sus materias
Usuario (estudiante)
Inscribirse a materias
Realizar pagos del 50% o 100%

Advertencias importantes
Evita modificar el backend si no conoces el funcionamiento del initializer, las migrations o la arquitectura hexagonal del proyecto.
No debes realizar cambios en /service ni en context/auth del frontend a menos que entiendas completamente su estructura interna.
