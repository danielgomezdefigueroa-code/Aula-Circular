cat > README.md <<'EOF'
# ♻️ Aula Circular

**Comparte recursos, reutiliza materiales y conecta con tu comunidad educativa.**

![Node.js](https://img.shields.io/badge/Node.js-24-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css&logoColor=white)

---

## 🌱 ¿Qué es Aula Circular?

Aula Circular es una aplicación web que facilita la gestión, el préstamo,
la cesión y el intercambio de materiales educativos dentro de un centro
de enseñanza.

El proyecto nace de la necesidad de centralizar los recursos disponibles,
reducir el desperdicio de materiales, facilitar el acceso a la documentación
académica y fomentar la economía circular en el ámbito educativo.

## 🎯 ¿A quién va dirigido?

- 🎓 **Alumnado:** consulta de recursos, préstamos, cesiones, intercambios
  y acceso a documentación académica.
- 👩‍🏫 **Profesorado:** gestión de inventario, documentación, solicitudes,
  préstamos y validación de cuentas.
- ⚙️ **Administración:** gestión de usuarios, permisos, cursos y categorías.

## ✨ Funcionalidades principales

- 📚 Biblioteca de recursos físicos, digitales y enlaces educativos.
- 🤝 Préstamo, cesión e intercambio de materiales.
- 📦 Gestión de ejemplares y disponibilidad.
- 📄 Documentación con control de versiones y acceso por curso.
- 🔐 Registro, autenticación y permisos según el rol.
- 👤 Espacio personal, historial y avisos.
- 🛠️ Paneles de gestión docente y administrativa.
- 📖 Manuales de usuario integrados en la aplicación.

## 💻 Tecnologías

| Área | Tecnología |
|---|---|
| 🎨 Frontend | HTML5, CSS3 y JavaScript |
| ⚙️ Backend | Node.js y Express |
| 🗄️ Base de datos | PostgreSQL |
| 🔗 Comunicación | API REST |
| 🛡️ Seguridad | Sesiones, CSRF y control de permisos |
| 🧪 Pruebas | Node.js Test Runner |
| 🌿 Control de versiones | Git y GitHub |

## 📥 Instalación

### Requisitos previos

- Git.
- Node.js 24 y npm.
- PostgreSQL 17.

### 1. Clonar el repositorio

```bash
git clone https://github.com/danielgomezdefigueroa-code/Aula-Circular.git
cd Aula-Circular
npm ci
```

### 2. Preparar PostgreSQL

Con PostgreSQL iniciado, acceder como administrador:

```bash
psql -h 127.0.0.1 -U postgres -d postgres
```

Crear el usuario y la base de datos:

```sql
CREATE ROLE aula_app LOGIN;
\password aula_app
CREATE DATABASE aula_circular OWNER aula_app;
\q
```

Si el usuario o la base ya existen, comprobar su configuración
antes de continuar. No es necesario volver a crearlos.

### 3. Configurar el entorno

```bash
cp -n .env.example .env
```

Editar el archivo `.env` con los datos de conexión locales.

```env
NODE_ENV=development
PORT=3000
APP_ORIGIN=http://127.0.0.1:3000
PGHOST=127.0.0.1
PGPORT=5432
PGDATABASE=aula_circular
PGUSER=aula_app
PGPASSWORD=TU_CONTRASENA_LOCAL
SESSION_SECRET=
```

Preparar la configuración y aplicar las migraciones:

```bash
npm run preparar
npm run migrar
```

> 🔒 No compartir ni subir el archivo `.env` al repositorio.

### 4. Cargar datos de demostración

Para preparar el catálogo inicial:

```bash
psql -h 127.0.0.1 -U aula_app -d aula_circular -W -v ON_ERROR_STOP=1 -f sql/001_laboratorio.sql
```

Crear las cuentas ficticias de demostración:

```bash
npm run datos:demo
```

Para reproducir el catálogo final completo, incluyendo documentos,
versiones y archivos verificados, consultar la
[guía de regeneración T20](docs/T20_CATALOGO_FINAL_RAISA.md).

La regeneración completa debe realizarse en una instalación auxiliar,
con su propia base de datos y almacenamiento privado.

## 🚀 Arranque de la aplicación

```bash
npm run dev
```

Abrir en el navegador:

🌐 **http://127.0.0.1:3000**

También se puede iniciar sin vigilancia de cambios:

```bash
npm start
```

Para detener el servidor, pulsar `Ctrl+C`.

## 🧪 Pruebas

El proyecto incluye pruebas automatizadas de seguridad, permisos,
concurrencia, préstamos, documentación e integridad de datos.

Ejecutar sobre una base de datos local exclusiva de ensayo:

```bash
npm test
```

## 📊 Catálogo de demostración

La entrega final incluye un catálogo reproducible con:

| Elemento | Cantidad |
|---|---:|
| 📚 Recursos | 16 |
| 📦 Ejemplares físicos | 17 |
| 🤝 Anuncios del alumnado | 7 |
| 📄 Documentos | 11 |
| 🗂️ Versiones documentales | 16 |
| 🔐 Archivos verificados mediante SHA-256 | 16 |
| 📖 Manuales de usuario | 2 |

## 📖 Documentación

- 🛠️ [Guía de instalación y laboratorio](docs/GUIA-LABORATORIO.md)
- 🎓 [Manual del buen alumno](public/manuales/manual-del-buen-alumno.pdf)
- 👩‍🏫 [Manual del profesor](public/manuales/manual-del-profesor.pdf)
- 📋 [Inventario final](docs/T20_INVENTARIO.csv)
- ⚖️ [Origen, licencias y permisos](docs/T20_LICENCIAS.md)
- 🔧 [Guía de mantenimiento](docs/T20_GUIA_MANTENIMIENTO.md)
- 🔄 [Regeneración del catálogo](docs/T20_CATALOGO_FINAL_RAISA.md)

## 🚧 Estado del proyecto y futuras mejoras

La versión académica cuenta con las funcionalidades principales
integradas y verificadas en un entorno local.

Como posibles líneas de continuidad se plantean:

- 🌐 Despliegue en un entorno de producción con HTTPS.
- 🏫 Validación con usuarios de un centro educativo real.
- 📈 Ampliación de las pruebas de rendimiento y escalabilidad.
- ♿ Mejoras de accesibilidad y experiencia de usuario.
- ⚙️ Automatización del despliegue y mantenimiento.

## 👥 Autores

Proyecto desarrollado de forma colaborativa durante la Formación
en Centros de Trabajo del ciclo de Desarrollo de Aplicaciones Web (DAW).

- Daniel Figueroa
- Federico Aguado
- Raisa J Ochoa
- Miguel Piña
- Jaime Romero
- Alberto Hernández
- Daniel Abarca

---

💚 **Aula Circular — Tecnología, educación y reutilización de recursos.**