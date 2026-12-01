# Plataforma de Reservas y Servicios Hoteleros (Front-end)

Aplicación web en Angular para gestionar las habitaciones, los servicios y las reservas de un hotel. Consume la API REST del proyecto [plataforma-reservas](https://github.com/diegokais9-dotcom/plataforma-reservas).

Proyecto del curso **Desarrollo Web Integrado** (Universidad Tecnológica del Perú, sección 34380, Grupo 4, ciclo 2026-II).

## Sistema desplegado

| Componente | Dirección |
| ---------- | --------- |
| Aplicación web (Vercel) | https://plataforma-reservas-frontend.vercel.app |
| API REST (Railway) | https://plataforma-reservas-production-12eaa50b.up.railway.app/api |

## Tecnologías

| Componente | Versión / herramienta |
| ---------- | --------------------- |
| Framework | Angular 21.2.9 (componentes standalone, signals, Reactive Forms) |
| Lenguaje | TypeScript |
| Estilos | SCSS |
| Node.js / npm | 24.15.0 / 11.12.1 |

## Requisitos

- Node.js 24 y npm 11
- Angular CLI (`npm install -g @angular/cli`)
- El back-end en ejecución en `http://localhost:8080` (ver su README), o usar el desplegado en Railway

## Cómo ejecutarlo en local

1. Instalar las dependencias (solo la primera vez):

```
npm install
```

2. Iniciar el servidor de desarrollo:

```
ng serve
```

3. Abrir `http://localhost:4200` en el navegador.

## Entornos

| Archivo | Se usa en | URL de la API |
| ------- | --------- | ------------- |
| `src/environments/environment.development.ts` | `ng serve` | `http://localhost:8080/api` |
| `src/environments/environment.ts` | Compilación de producción (`ng build`) | API en Railway |

Para apuntar a otro servidor, se cambia el valor `apiUrl` del archivo correspondiente.

## Cuentas de prueba

| Rol | Correo | Contraseña |
| --- | ------ | ---------- |
| Administrador | `admin@hotel.com` | `Admin1234` |
| Cliente | `cliente@hotel.com` | `Cliente123` |

El administrador se crea automáticamente al iniciar el back-end. El cliente se crea desde la pantalla de registro. Son credenciales de demostración.

## Pantallas y rutas

| Ruta | Pantalla | Acceso |
| ---- | -------- | ------ |
| `/login` | Inicio de sesión | Pública |
| `/registro` | Registro de clientes | Pública |
| `/habitaciones` | Listado; el administrador registra, edita y elimina | Requiere sesión |
| `/servicios` | Listado; el administrador registra, edita y elimina | Requiere sesión |
| `/reservas` | Nueva reserva y mis reservas; el administrador ve todas | Requiere sesión |

## Estructura

```
src
├── app
│   ├── guards         authGuard: protege las rutas
│   ├── interceptors   authInterceptor: agrega el token JWT
│   ├── pages          login, registro, habitaciones, reservas, servicios
│   └── services       auth, habitacion, reserva, servicio (HttpClient)
├── environments       URL de la API
└── models             Interfaces de TypeScript
```

## Autenticación

- El login guarda el token JWT y los datos del usuario en `localStorage` (claves `token` y `usuario`).
- El interceptor envía `Authorization: Bearer <token>` en todas las peticiones, salvo login y registro.
- Los botones y formularios de administración solo se muestran al rol `ROLE_ADMIN`. La autorización real la aplica el back-end (responde 403 si no hay permisos).

## Despliegue

El front-end se publica en Vercel, conectado a este repositorio (rama `main`) con el preset de Angular. Cada cambio subido a `main` se publica de nuevo.

## Integrantes

- Contreras Mamani, Diego Andrés
- Hervis Alarcón, Rodrigo Orlando
- Tenorio Rojas, Kevin Antony
- Blanco Vilca, Luis Abner

**Docente:** Wenceslao Hooberth Chávez Bedoya
