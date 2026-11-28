import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ServicioService } from '../../services/servicio.service';
import { AuthService } from '../../services/auth.service';
import { Servicio } from '../../../models/servicio.models';

@Component({
  selector: 'app-servicios',
  imports: [ReactiveFormsModule],
  templateUrl: './servicios.html',
  styleUrl: './servicios.scss',
})
export class Servicios implements OnInit {
  private servicioService = inject(ServicioService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  servicios = signal<Servicio[]>([]);
  cargando = signal(true);
  mensajeError = signal('');
  nombreUsuario = signal('');
  esAdmin = signal(false);

  guardando = signal(false);
  errorFormulario = signal('');
  exitoFormulario = signal('');

  // Id del servicio que se está editando (null = modo registrar)
  editandoId = signal<number | null>(null);

  // Mensajes de las acciones sobre la tabla (eliminar)
  errorAccion = signal('');
  exitoAccion = signal('');

  formulario = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    descripcion: ['', [Validators.maxLength(500)]],
    precio: [0, [Validators.required, Validators.min(0.01)]],
    activo: [true],
  });

  ngOnInit(): void {
    if (!this.authService.estaLogueado()) {
      this.router.navigate(['/login']);
      return;
    }
    this.nombreUsuario.set(this.authService.getUsuario()?.nombre ?? '');
    this.esAdmin.set(this.authService.esAdmin());
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.mensajeError.set('');

    this.servicioService.listar().subscribe({
      next: (datos) => {
        this.servicios.set(datos);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        if (err.status === 0) {
          this.mensajeError.set('No se pudo conectar con el servidor.');
        } else if (err.status === 401 || err.status === 403) {
          this.mensajeError.set('Tu sesión no es válida o no tienes permisos.');
        } else {
          this.mensajeError.set('Ocurrió un error al cargar los servicios.');
        }
      },
    });
  }

  // Sirve para registrar o para actualizar, según si hay un servicio en edición
  guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.errorFormulario.set('');
    this.exitoFormulario.set('');
    this.errorAccion.set('');
    this.exitoAccion.set('');

    const id = this.editandoId();
    const datos = this.formulario.getRawValue();

    if (id === null) {
      this.servicioService.crear(datos).subscribe({
        next: (creado) => {
          this.guardando.set(false);
          this.exitoFormulario.set(`Servicio "${creado.nombre}" registrado correctamente.`);
          this.reiniciarFormulario();
          this.cargar();
        },
        error: (err) => this.manejarErrorGuardado(err, 'registrar'),
      });
    } else {
      this.servicioService.actualizar(id, datos).subscribe({
        next: (actualizado) => {
          this.guardando.set(false);
          this.exitoFormulario.set(`Servicio "${actualizado.nombre}" actualizado correctamente.`);
          this.editandoId.set(null);
          this.reiniciarFormulario();
          this.cargar();
        },
        error: (err) => this.manejarErrorGuardado(err, 'actualizar'),
      });
    }
  }

  editar(s: Servicio): void {
    this.editandoId.set(s.id as number);
    this.errorFormulario.set('');
    this.exitoFormulario.set('');
    this.errorAccion.set('');
    this.exitoAccion.set('');

    this.formulario.setValue({
      nombre: s.nombre,
      descripcion: s.descripcion ?? '',
      precio: s.precio,
      activo: s.activo,
    });

    setTimeout(() => {
      document.getElementById('formulario-servicio')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  cancelarEdicion(): void {
    this.editandoId.set(null);
    this.errorFormulario.set('');
    this.exitoFormulario.set('');
    this.reiniciarFormulario();
  }

  eliminar(s: Servicio): void {
    if (!confirm(`¿Eliminar el servicio "${s.nombre}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    this.errorAccion.set('');
    this.exitoAccion.set('');
    this.errorFormulario.set('');
    this.exitoFormulario.set('');

    this.servicioService.eliminar(s.id as number).subscribe({
      next: () => {
        this.exitoAccion.set(`Servicio "${s.nombre}" eliminado correctamente.`);
        if (this.editandoId() === s.id) {
          this.cancelarEdicion();
        }
        this.cargar();
      },
      error: (err) => {
        if (err.status === 0) {
          this.errorAccion.set('No se pudo conectar con el servidor.');
        } else if (err.status === 403) {
          this.errorAccion.set('No tienes permisos para eliminar servicios.');
        } else if (err.status === 404) {
          this.errorAccion.set('El servicio ya no existe.');
        } else {
          this.errorAccion.set('Ocurrió un error al eliminar el servicio.');
        }
      },
    });
  }

  cerrarSesion(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  private reiniciarFormulario(): void {
    this.formulario.reset({ nombre: '', descripcion: '', precio: 0, activo: true });
  }

  private manejarErrorGuardado(err: { status: number }, accion: string): void {
    this.guardando.set(false);
    if (err.status === 0) {
      this.errorFormulario.set('No se pudo conectar con el servidor.');
    } else if (err.status === 403) {
      this.errorFormulario.set(`No tienes permisos para ${accion} servicios.`);
    } else if (err.status === 404) {
      this.errorFormulario.set('El servicio ya no existe.');
    } else if (err.status === 409) {
      this.errorFormulario.set('Ya existe un servicio con ese nombre.');
    } else if (err.status === 400) {
      this.errorFormulario.set('Los datos enviados no son válidos.');
    } else {
      this.errorFormulario.set(`Ocurrió un error al ${accion} el servicio.`);
    }
  }
}