import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HabitacionService } from '../../services/habitacion.service';
import { AuthService } from '../../services/auth.service';
import { Habitacion } from '../../../models/habitacion.models';

@Component({
  selector: 'app-habitaciones',
  imports: [ReactiveFormsModule],
  templateUrl: './habitaciones.html',
  styleUrl: './habitaciones.scss',
})
export class Habitaciones implements OnInit {
  private habitacionService = inject(HabitacionService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  habitaciones = signal<Habitacion[]>([]);
  cargando = signal(true);
  mensajeError = signal('');
  nombreUsuario = signal('');
  esAdmin = signal(false);

  guardando = signal(false);
  errorFormulario = signal('');
  exitoFormulario = signal('');

  // Id de la habitación que se está editando (null = modo registrar)
  editandoId = signal<number | null>(null);

  // Mensajes de las acciones sobre la tabla (eliminar)
  errorAccion = signal('');
  exitoAccion = signal('');

  formulario = this.fb.nonNullable.group({
    numero: ['', [Validators.required, Validators.maxLength(10)]],
    tipo: ['SIMPLE', [Validators.required]],
    capacidad: [1, [Validators.required, Validators.min(1)]],
    precioNoche: [0, [Validators.required, Validators.min(0.01)]],
    estado: ['DISPONIBLE', [Validators.required]],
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

    this.habitacionService.listar().subscribe({
      next: (datos) => {
        this.habitaciones.set(datos);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        if (err.status === 0) {
          this.mensajeError.set('No se pudo conectar con el servidor.');
        } else if (err.status === 401 || err.status === 403) {
          this.mensajeError.set('Tu sesión no es válida o no tienes permisos.');
        } else {
          this.mensajeError.set('Ocurrió un error al cargar las habitaciones.');
        }
      },
    });
  }

  // Sirve para registrar o para actualizar, según si hay una habitación en edición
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
      this.habitacionService.crear(datos).subscribe({
        next: (creada) => {
          this.guardando.set(false);
          this.exitoFormulario.set(`Habitación ${creada.numero} registrada correctamente.`);
          this.reiniciarFormulario();
          this.cargar();
        },
        error: (err) => this.manejarErrorGuardado(err, 'registrar'),
      });
    } else {
      this.habitacionService.actualizar(id, datos).subscribe({
        next: (actualizada) => {
          this.guardando.set(false);
          this.exitoFormulario.set(`Habitación ${actualizada.numero} actualizada correctamente.`);
          this.editandoId.set(null);
          this.reiniciarFormulario();
          this.cargar();
        },
        error: (err) => this.manejarErrorGuardado(err, 'actualizar'),
      });
    }
  }

  editar(h: Habitacion): void {
    this.editandoId.set(h.id as number);
    this.errorFormulario.set('');
    this.exitoFormulario.set('');
    this.errorAccion.set('');
    this.exitoAccion.set('');

    this.formulario.setValue({
      numero: h.numero,
      tipo: h.tipo,
      capacidad: h.capacidad,
      precioNoche: h.precioNoche,
      estado: h.estado,
    });

    setTimeout(() => {
      document.getElementById('formulario-habitacion')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  cancelarEdicion(): void {
    this.editandoId.set(null);
    this.errorFormulario.set('');
    this.exitoFormulario.set('');
    this.reiniciarFormulario();
  }

  eliminar(h: Habitacion): void {
    if (!confirm(`¿Eliminar la habitación ${h.numero}? Esta acción no se puede deshacer.`)) {
      return;
    }

    this.errorAccion.set('');
    this.exitoAccion.set('');
    this.errorFormulario.set('');
    this.exitoFormulario.set('');

    this.habitacionService.eliminar(h.id as number).subscribe({
      next: () => {
        this.exitoAccion.set(`Habitación ${h.numero} eliminada correctamente.`);
        if (this.editandoId() === h.id) {
          this.cancelarEdicion();
        }
        this.cargar();
      },
      error: (err) => {
        if (err.status === 0) {
          this.errorAccion.set('No se pudo conectar con el servidor.');
        } else if (err.status === 403) {
          this.errorAccion.set('No tienes permisos para eliminar habitaciones.');
        } else if (err.status === 404) {
          this.errorAccion.set('La habitación ya no existe.');
        } else if (err.status === 409 || err.status === 500) {
          this.errorAccion.set('No se pudo eliminar la habitación. Es posible que tenga reservas asociadas.');
        } else {
          this.errorAccion.set('Ocurrió un error al eliminar la habitación.');
        }
      },
    });
  }

  irAReservas(): void {
    this.router.navigate(['/reservas']);
  }

  cerrarSesion(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  private reiniciarFormulario(): void {
    this.formulario.reset({
      numero: '',
      tipo: 'SIMPLE',
      capacidad: 1,
      precioNoche: 0,
      estado: 'DISPONIBLE',
    });
  }

  private manejarErrorGuardado(err: { status: number }, accion: string): void {
    this.guardando.set(false);
    if (err.status === 0) {
      this.errorFormulario.set('No se pudo conectar con el servidor.');
    } else if (err.status === 403) {
      this.errorFormulario.set(`No tienes permisos para ${accion} habitaciones.`);
    } else if (err.status === 404) {
      this.errorFormulario.set('La habitación ya no existe.');
    } else if (err.status === 409) {
      this.errorFormulario.set('Ya existe una habitación con ese número.');
    } else if (err.status === 400) {
      this.errorFormulario.set('Los datos enviados no son válidos.');
    } else {
      this.errorFormulario.set(`Ocurrió un error al ${accion} la habitación.`);
    }
  }
}