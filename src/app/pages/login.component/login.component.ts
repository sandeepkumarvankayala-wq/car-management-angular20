import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DemoSessionService } from '../../services/demo-session.service';

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private readonly session = inject(DemoSessionService);
  private readonly router = inject(Router);
  email = '';
  password = '';
  error = signal('');
  submitting = signal(false);

  async signIn() {
    this.error.set('');
    this.submitting.set(true);
    try {
      if (!await this.session.login(this.email, this.password)) {
        this.error.set('Email or password is incorrect. Invited users can register with their assigned email.');
        return;
      }

      await this.router.navigateByUrl('/');
    } catch (error) {
      this.error.set(error instanceof Error ? `Sign-in failed: ${error.message}` : 'Sign-in failed. Please try again.');
    } finally {
      this.submitting.set(false);
    }
  }
}
